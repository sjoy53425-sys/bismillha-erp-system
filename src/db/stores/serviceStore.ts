import { ServiceJobTicket, ServiceStage, WarrantyStatus } from '../../types';
import { ERPDatabase } from '../../types';

export class ServiceStore {
  public static getServiceTickets(db: ERPDatabase): ServiceJobTicket[] {
    return db.serviceTickets || [];
  }

  public static getServiceTicketById(db: ERPDatabase, id: string): ServiceJobTicket | undefined {
    return (db.serviceTickets || []).find(t => t.id === id || t.ticketNumber === id);
  }

  public static lookupWarrantyByImeiOrPhone(db: ERPDatabase, query: string): {
    warrantyStatus: WarrantyStatus;
    invoiceNo?: string;
    purchaseDate?: string;
    productName?: string;
    customerName?: string;
    customerPhone?: string;
    warrantyExpiresDate?: string;
  } {
    const cleanQuery = query.trim().toLowerCase();

    // 1. Search in Sale Invoices
    for (const inv of (db.saleInvoices || [])) {
      for (const item of inv.items) {
        const matchesImei = (item.imei1 && item.imei1.toLowerCase() === cleanQuery) || (item.imei2 && item.imei2.toLowerCase() === cleanQuery);
        const matchesCustomer = inv.customerPhone.toLowerCase().includes(cleanQuery) || inv.customerName.toLowerCase().includes(cleanQuery);
        
        if (matchesImei || (cleanQuery.length > 5 && matchesCustomer)) {
          const purchaseDate = new Date(inv.date);
          const warrantyMonths = item.warrantyMonths || 12; // default 12 months for electronics/furniture
          const expDate = new Date(purchaseDate);
          expDate.setMonth(expDate.getMonth() + warrantyMonths);

          const now = new Date();
          const isValid = now <= expDate;

          return {
            warrantyStatus: isValid ? 'Valid' : 'Expired',
            invoiceNo: inv.invoiceNumber,
            purchaseDate: inv.date,
            productName: item.productName,
            customerName: inv.customerName,
            customerPhone: inv.customerPhone,
            warrantyExpiresDate: expDate.toISOString().split('T')[0]
          };
        }
      }
    }

    return { warrantyStatus: 'No Warranty' };
  }

  public static createServiceTicket(db: ERPDatabase, ticketData: Omit<ServiceJobTicket, 'id' | 'createdAt'>): ServiceJobTicket {
    if (!db.serviceTickets) db.serviceTickets = [];

    const count = db.serviceTickets.length + 1;
    const ticketNumber = ticketData.ticketNumber || `SRV-2026-${String(count).padStart(4, '0')}`;

    const newTicket: ServiceJobTicket = {
      ...ticketData,
      id: 'srv-' + Date.now(),
      ticketNumber,
      createdAt: new Date().toISOString()
    };

    db.serviceTickets.unshift(newTicket);
    return newTicket;
  }

  public static updateServiceStage(
    db: ERPDatabase,
    ticketId: string,
    stage: ServiceStage,
    notes?: string,
    technician?: string
  ): ServiceJobTicket | null {
    const ticket = (db.serviceTickets || []).find(t => t.id === ticketId);
    if (!ticket) return null;

    ticket.stage = stage;
    if (notes) {
      ticket.technicianNotes = ticket.technicianNotes ? `${ticket.technicianNotes}\n[${new Date().toLocaleDateString()}] ${notes}` : notes;
    }
    if (technician) ticket.assignedTechnician = technician;
    if (stage === 'Delivered') {
      ticket.actualDeliveryDate = new Date().toISOString().split('T')[0];
    }

    return ticket;
  }

  public static updateServiceCostAndPayment(
    db: ERPDatabase,
    ticketId: string,
    updates: {
      sparePartsCost?: number;
      laborCharge?: number;
      discount?: number;
      paidAmount?: number;
    }
  ): ServiceJobTicket | null {
    const ticket = (db.serviceTickets || []).find(t => t.id === ticketId);
    if (!ticket) return null;

    if (updates.sparePartsCost !== undefined) ticket.sparePartsCost = updates.sparePartsCost;
    if (updates.laborCharge !== undefined) ticket.laborCharge = updates.laborCharge;
    if (updates.discount !== undefined) ticket.discount = updates.discount;

    ticket.totalCost = Math.max(0, (ticket.sparePartsCost || 0) + (ticket.laborCharge || 0) - (ticket.discount || 0));

    if (updates.paidAmount !== undefined) {
      ticket.paidAmount = updates.paidAmount;
      ticket.dueAmount = Math.max(0, ticket.totalCost - ticket.paidAmount);
      ticket.paymentStatus = ticket.dueAmount === 0 ? 'Paid' : ticket.paidAmount > 0 ? 'Partial' : 'Unpaid';
    }

    return ticket;
  }

  public static getServiceAnalytics(db: ERPDatabase) {
    const tickets = db.serviceTickets || [];
    let pendingCount = 0;
    let inRepairCount = 0;
    let readyCount = 0;
    let totalServiceRevenue = 0;

    tickets.forEach(t => {
      if (t.stage === 'Received' || t.stage === 'Diagnosis') pendingCount++;
      if (t.stage === 'Sent to Technician' || t.stage === 'Awaiting Parts') inRepairCount++;
      if (t.stage === 'Repaired' || t.stage === 'Ready for Delivery') readyCount++;
      totalServiceRevenue += t.paidAmount || 0;
    });

    return {
      totalTickets: tickets.length,
      pendingCount,
      inRepairCount,
      readyCount,
      totalServiceRevenue
    };
  }
}
