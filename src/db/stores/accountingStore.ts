import { Account, Transaction, Expense } from '../../types';
import { ERPDatabase } from '../../types';

export class AccountingStore {
  // ================= ACCOUNTS / BANKING =================
  public static getAccounts(db: ERPDatabase): Account[] {
    return db.accounts || [];
  }

  public static getAccountById(db: ERPDatabase, id: string): Account | undefined {
    return db.accounts.find(a => a.id === id);
  }

  public static addAccount(db: ERPDatabase, account: Omit<Account, 'id'>): Account {
    const newAccount: Account = {
      ...account,
      id: 'acc-' + Date.now()
    };
    db.accounts.push(newAccount);
    return newAccount;
  }

  public static updateAccount(db: ERPDatabase, id: string, updates: Partial<Account>): Account | null {
    const index = db.accounts.findIndex(a => a.id === id);
    if (index === -1) return null;
    db.accounts[index] = { ...db.accounts[index], ...updates };
    return db.accounts[index];
  }

  public static deleteAccount(db: ERPDatabase, id: string): boolean {
    const index = db.accounts.findIndex(a => a.id === id);
    if (index === -1) return false;
    db.accounts.splice(index, 1);
    return true;
  }

  // ================= TRANSACTIONS / JOURNALS =================
  public static getTransactions(db: ERPDatabase): Transaction[] {
    return db.transactions || [];
  }

  public static addTransaction(db: ERPDatabase, transaction: Omit<Transaction, 'id'>): Transaction {
    const newTrx: Transaction = {
      ...transaction,
      id: 'trx-' + Date.now()
    };
    db.transactions.unshift(newTrx);

    // Update account balances
    const account = db.accounts.find(a => a.id === transaction.accountId);
    if (account) {
      if (transaction.type === 'Deposit' || transaction.type === 'Income' || transaction.type === 'Invoice Payment') {
        account.balance += transaction.amount;
      } else {
        account.balance -= transaction.amount;
      }
    }

    return newTrx;
  }

  // ================= EXPENSES =================
  public static getExpenses(db: ERPDatabase): Expense[] {
    return db.expenses || [];
  }

  public static addExpense(db: ERPDatabase, expense: Omit<Expense, 'id' | 'createdAt'>): Expense {
    const newExpense: Expense = {
      ...expense,
      id: 'exp-' + Date.now(),
      createdAt: new Date().toISOString()
    };
    db.expenses.unshift(newExpense);

    // Deduct from linked account
    const account = db.accounts.find(a => a.id === expense.accountId);
    if (account) {
      account.balance -= expense.amount;
    }

    return newExpense;
  }

  public static deleteExpense(db: ERPDatabase, id: string): boolean {
    const index = db.expenses.findIndex(e => e.id === id);
    if (index === -1) return false;
    db.expenses.splice(index, 1);
    return true;
  }
}
