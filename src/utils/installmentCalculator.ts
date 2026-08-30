import { InstallmentSchedule, InstallmentFrequency, InstallmentSale } from '../types';

export interface InstallmentCalculationInput {
  grandTotal: number;
  downPayment: number;
  installmentMonths: number;
  interestRatePercent?: number; // annual or total percentage
  frequency?: InstallmentFrequency;
  startDate?: string;
}

export interface CalculatedInstallmentPlan {
  totalProductPrice: number;
  downPayment: number;
  principalBalance: number;
  interestRatePercent: number;
  totalInterest: number;
  totalPayable: number;
  installmentCount: number;
  monthlyAmount: number;
  frequency: InstallmentFrequency;
  startDate: string;
  maturityDate: string;
  schedules: InstallmentSchedule[];
}

export class InstallmentCalculator {
  /**
   * Generates a complete installment schedule plan based on principal, down payment, interest, and frequency.
   */
  static calculatePlan(input: InstallmentCalculationInput): CalculatedInstallmentPlan {
    const grandTotal = Math.max(0, input.grandTotal);
    const downPayment = Math.max(0, Math.min(input.downPayment, grandTotal));
    const principalBalance = Math.max(0, grandTotal - downPayment);
    const months = Math.max(1, input.installmentMonths || 3);
    const interestRate = Math.max(0, input.interestRatePercent || 0);
    const frequency: InstallmentFrequency = input.frequency || 'Monthly';
    const startDateStr = input.startDate || new Date().toISOString().split('T')[0];

    // Calculate interest (e.g. flat rate on principal balance)
    const totalInterest = (principalBalance * (interestRate / 100)) * (months / 12);
    const totalPayable = principalBalance + totalInterest;
    
    // Installment count based on frequency
    let installmentCount = months;
    if (frequency === 'Weekly') {
      installmentCount = months * 4;
    } else if (frequency === 'Bi-Weekly') {
      installmentCount = months * 2;
    }

    const rawInstallmentAmount = totalPayable / installmentCount;
    const monthlyAmount = Math.round(rawInstallmentAmount * 100) / 100;

    const schedules: InstallmentSchedule[] = [];
    let currentDueDate = new Date(startDateStr);

    for (let i = 1; i <= installmentCount; i++) {
      // Advance date based on frequency
      if (frequency === 'Monthly') {
        currentDueDate.setMonth(currentDueDate.getMonth() + 1);
      } else if (frequency === 'Weekly') {
        currentDueDate.setDate(currentDueDate.getDate() + 7);
      } else if (frequency === 'Bi-Weekly') {
        currentDueDate.setDate(currentDueDate.getDate() + 14);
      }

      const dueDateIso = currentDueDate.toISOString().split('T')[0];
      const isLast = i === installmentCount;
      const scheduledAmount = isLast 
        ? Math.round((totalPayable - (monthlyAmount * (installmentCount - 1))) * 100) / 100 
        : monthlyAmount;

      const principalPart = isLast
        ? Math.round((principalBalance - ((principalBalance / installmentCount) * (installmentCount - 1))) * 100) / 100
        : Math.round((principalBalance / installmentCount) * 100) / 100;

      const interestPart = Math.round((scheduledAmount - principalPart) * 100) / 100;

      schedules.push({
        installmentNo: i,
        dueDate: dueDateIso,
        amount: scheduledAmount,
        principalAmount: Math.max(0, principalPart),
        interestAmount: Math.max(0, interestPart),
        paidAmount: 0,
        status: 'Pending',
        penalty: 0,
        notes: `Installment ${i} of ${installmentCount} (${frequency})`
      });
    }

    const maturityDate = schedules.length > 0 ? schedules[schedules.length - 1].dueDate : startDateStr;

    return {
      totalProductPrice: grandTotal,
      downPayment,
      principalBalance,
      interestRatePercent: interestRate,
      totalInterest: Math.round(totalInterest * 100) / 100,
      totalPayable: Math.round(totalPayable * 100) / 100,
      installmentCount,
      monthlyAmount,
      frequency,
      startDate: startDateStr,
      maturityDate,
      schedules
    };
  }

  /**
   * Updates overdue status on installment schedules by checking current date against due dates.
   */
  static evaluateOverdueSchedules(schedules: InstallmentSchedule[]): {
    updatedSchedules: InstallmentSchedule[];
    totalOverdue: number;
    overdueCount: number;
  } {
    const today = new Date().toISOString().split('T')[0];
    let totalOverdue = 0;
    let overdueCount = 0;

    const updatedSchedules = schedules.map(sch => {
      if (sch.status === 'Paid') return sch;

      if (sch.dueDate < today && sch.paidAmount < sch.amount) {
        overdueCount++;
        const remaining = sch.amount - sch.paidAmount;
        totalOverdue += remaining;
        return {
          ...sch,
          status: 'Overdue' as const
        };
      }
      return sch;
    });

    return {
      updatedSchedules,
      totalOverdue: Math.round(totalOverdue * 100) / 100,
      overdueCount
    };
  }

  /**
   * Formats currency or returns default display string.
   */
  static formatCurrency(amount: number, symbol = '৳'): string {
    return `${symbol}${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
  }
}
