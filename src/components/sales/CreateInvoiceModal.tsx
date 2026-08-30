import React, { useState, useEffect } from 'react';
import { DollarSign, FileText, Receipt } from 'lucide-react';
import { CashSaleInvoiceModal } from './CashSaleInvoiceModal';
import { DueSaleInvoiceModal } from './DueSaleInvoiceModal';
import { InstallmentCollectionInvoiceModal } from './InstallmentCollectionInvoiceModal';

export type InvoiceMode = 'cash' | 'due' | 'collection';

interface CreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvoiceCreated: (invoiceId?: string) => void;
  initialMode?: InvoiceMode;
}

export const CreateInvoiceModal: React.FC<CreateInvoiceModalProps> = ({
  isOpen,
  onClose,
  onInvoiceCreated,
  initialMode = 'cash'
}) => {
  const [currentMode, setCurrentMode] = useState<InvoiceMode>(initialMode);

  useEffect(() => {
    if (isOpen) {
      setCurrentMode(initialMode);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  if (currentMode === 'cash') {
    return (
      <CashSaleInvoiceModal
        isOpen={isOpen}
        onClose={onClose}
        onInvoiceCreated={(id) => onInvoiceCreated(id)}
        onSwitchToDueSale={() => setCurrentMode('due')}
        onSwitchToCollection={() => setCurrentMode('collection')}
      />
    );
  }

  if (currentMode === 'due') {
    return (
      <DueSaleInvoiceModal
        isOpen={isOpen}
        onClose={onClose}
        onInvoiceCreated={(id) => onInvoiceCreated(id)}
        onSwitchToCashSale={() => setCurrentMode('cash')}
        onSwitchToCollection={() => setCurrentMode('collection')}
      />
    );
  }

  return (
    <InstallmentCollectionInvoiceModal
      isOpen={isOpen}
      onClose={onClose}
      onPaymentRecorded={(recNo) => onInvoiceCreated(recNo)}
      onSwitchToCashSale={() => setCurrentMode('cash')}
      onSwitchToDueSale={() => setCurrentMode('due')}
    />
  );
};
