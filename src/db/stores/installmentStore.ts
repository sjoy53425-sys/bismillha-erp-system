import { InstallmentSale, InstallmentSchedule, InstallmentStatus, PaymentMethod } from '../../types';
import { ERPDatabase } from '../../types';

export class InstallmentStore {
  public static getInstallmentSales(db: ERPDatabase): InstallmentSale[] {
    return db.installmentSales || [];
  }

  public static getInstallmentSaleById(db: ERPDatabase, id: string): InstallmentSale | undefined {
    return (db.installmentSales || []).find(s => s.id === id || s.agreementNo === id);
  }

  /**
   * Generates installment schedules automatically
   */
  public static calculateInstallmentPlan(params: {
    totalProductPrice: number;
    downPayment: number;
    interestRatePercent: number; // Flat interest % e.g. 5%
    installmentCount: number; // e.g. 6 months
    frequency: 'Monthly' | 'Weekly' | 'Bi-Weekly';
    startDate: string;
  }): {
    principalBalance: number;
    totalInterest: number;
    totalPayable: number;
    monthlyInstallment: number;
    schedules: InstallmentSchedule[];
    maturityDate: string;
  } {
    const principalBalance = Math.max(0, params.totalProductPrice - params.downPayment);
    const totalInterest = (principalBalance * (params.interestRatePercent || 0)) / 100;
    const totalPayable = principalBalance + totalInterest;
    const installmentAmount = params.installmentCount > 0 ? Math.round((totalPayable / params.installmentCount) * 100) / 100 : 0;
    const principalPerMonth = params.installmentCount > 0 ? Math.round((principalBalance / params.installmentCount) * 100) / 100 : 0;
    const interestPerMonth = params.installmentCount > 0 ? Math.round((totalInterest / params.installmentCount) * 100) / 100 : 0;

    const schedules: InstallmentSchedule[] = [];
    const baseDate = new Date(params.startDate || new Date());

    for (let i = 1; i <= params.installmentCount; i++) {
      const dueDate = new Date(baseDate);
      if (params.frequency === 'Weekly') {
        dueDate.setDate(dueDate.getDate() + i * 7);
      } else if (params.frequency === 'Bi-Weekly') {
        dueDate.setDate(dueDate.getDate() + i * 14);
      } else {
        dueDate.setMonth(dueDate.getMonth() + i);
      }

      schedules.push({
        installmentNo: i,
        dueDate: dueDate.toISOString().split('T')[0],
        amount: installmentAmount,
        principalAmount: principalPerMonth,
        interestAmount: interestPerMonth,
        paidAmount: 0,
        status: 'Pending',
        penalty: 0
      });
    }

    const maturityDate = schedules.length > 0 ? schedules[schedules.length - 1].dueDate : params.startDate;

    return {
      principalBalance,
      totalInterest,
      totalPayable,
      monthlyInstallment: installmentAmount,
      schedules,
      maturityDate
    };
  }

  public static createInstallmentSale(db: ERPDatabase, saleData: Omit<InstallmentSale, 'id' | 'createdAt'>): InstallmentSale {
    if (!db.installmentSales) db.installmentSales = [];

    const count = db.installmentSales.length + 1;
    const agreementNo = saleData.agreementNo || `EMI-2026-${String(count).padStart(3, '0')}`;

    const newSale: InstallmentSale = {
      ...saleData,
      id: 'emi-' + Date.now(),
      agreementNo,
      createdAt: new Date().toISOString()
    };

    db.installmentSales.unshift(newSale);
    return newSale;
  }

  public static recordInstallmentPayment(
    db: ERPDatabase,
    installmentSaleId: string,
    installmentNo: number,
    payment: {
      amount: number;
      paymentMethod: PaymentMethod;
      transactionRef?: string;
      notes?: string;
      receivedBy?: string;
      penaltyPaid?: number;
    }
  ): { success: boolean; message: string; sale?: InstallmentSale } {
    const sale = (db.installmentSales || []).find(s => s.id === installmentSaleId);
    if (!sale) return { success: false, message: 'Installment Agreement not found' };

    const schedule = sale.schedules.find(sc => sc.installmentNo === installmentNo);
    if (!schedule) return { success: false, message: `Installment #${installmentNo} not found` };

    const payAmount = payment.amount;
    schedule.paidAmount = (schedule.paidAmount || 0) + payAmount;
    schedule.paidDate = new Date().toISOString().split('T')[0];
    schedule.paymentMethod = payment.paymentMethod;
    schedule.transactionRef = payment.transactionRef;
    schedule.notes = payment.notes;
    schedule.receivedBy = payment.receivedBy || 'Staff';
    if (payment.penaltyPaid) schedule.penalty = Math.max(0, (schedule.penalty || 0) - payment.penaltyPaid);

    if (schedule.paidAmount >= schedule.amount) {
      schedule.status = 'Paid';
    } else {
      schedule.status = 'Partial';
    }

    // Recalculate total paid and remaining due
    sale.totalPaid = sale.schedules.reduce((acc, curr) => acc + (curr.paidAmount || 0), 0);
    sale.remainingDue = Math.max(0, sale.totalPayable - sale.totalPaid);

    const allPaid = sale.schedules.every(sc => sc.status === 'Paid');
    if (allPaid) {
      sale.status = 'Completed';
    }

    return { success: true, message: 'Payment recorded successfully', sale };
  }

  public static getInstallmentAnalytics(db: ERPDatabase) {
    const sales = db.installmentSales || [];
    let totalEmiValue = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;
    let overdueCount = 0;
    let activeAgreements = 0;

    const todayStr = new Date().toISOString().split('T')[0];

    sales.forEach(sale => {
      totalEmiValue += sale.totalPayable || 0;
      totalCollected += sale.totalPaid || 0;
      totalOutstanding += sale.remainingDue || 0;
      if (sale.status === 'Active') activeAgreements++;

      sale.schedules.forEach(sc => {
        if (sc.status !== 'Paid' && sc.dueDate < todayStr) {
          overdueCount++;
        }
      });
    });

    return {
      totalEmiValue,
      totalCollected,
      totalOutstanding,
      overdueCount,
      activeAgreements,
      totalAgreements: sales.length
    };
  }
}
