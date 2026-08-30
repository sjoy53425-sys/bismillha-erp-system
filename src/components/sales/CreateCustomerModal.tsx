import React, { useState, useEffect } from 'react';
import {
  X,
  UserPlus,
  User,
  Phone,
  Mail,
  MapPin,
  Building,
  CreditCard,
  FileText,
  ShieldCheck,
  Calendar,
  Tag,
  Upload,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  Camera,
  Layers,
  Sparkles,
  MessageSquare,
  Landmark,
  UserCheck
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import { Customer, CustomerDocument, CustomerGroup, CustomerGuarantor } from '../../types';
import { collection, getDocs, doc, setDoc } from 'firebase/firestore';
import { db } from '../../db/firebase';
import { FirestoreSync } from '../../services/firestoreSyncService';
import { CustomerPhotoCameraModal } from './CustomerPhotoCameraModal';

interface CreateCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCustomerCreated: () => void;
  customerToEdit?: Customer | null;
}

export const CreateCustomerModal: React.FC<CreateCustomerModalProps> = ({
  isOpen,
  onClose,
  onCustomerCreated,
  customerToEdit
}) => {
  const settings = ERPStore.getSettings();
  const lastCustomer = ERPStore.getLastCustomer();
  const nextAutoId = ERPStore.getNextCustomerId();

  // Mode: Comprehensive Full KYC vs Fast POS
  const [formMode, setFormMode] = useState<'comprehensive' | 'quick'>('comprehensive');
  const [activeTab, setActiveTab] = useState<
    'general' | 'address' | 'finance' | 'documents' | 'guarantors' | 'crm'
  >('general');

  // General & Profile
  const [customerId, setCustomerId] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [designation, setDesignation] = useState('');
  const [customerGroup, setCustomerGroup] = useState<CustomerGroup>('Retail');
  const [status, setStatus] = useState<'Active' | 'Inactive' | 'Blocked'>('Active');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Contacts
  const [phone, setPhone] = useState('');
  const [alternativePhone, setAlternativePhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');

  // Address
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [division, setDivision] = useState('Dhaka');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Bangladesh');
  const [isShippingSameAsBilling, setIsShippingSameAsBilling] = useState(true);
  const [shippingAddress, setShippingAddress] = useState('');

  // Financial & Tax
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [openingBalanceType, setOpeningBalanceType] = useState<'Receivable (Due)' | 'Payable (Advance)'>('Receivable (Due)');
  const [creditLimit, setCreditLimit] = useState<number>(100000);
  const [paymentTerms, setPaymentTerms] = useState('Immediate');
  const [defaultDiscount, setDefaultDiscount] = useState<number>(0);
  const [binTaxNumber, setBinTaxNumber] = useState('');
  const [tradeLicenseNumber, setTradeLicenseNumber] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankBranch, setBankBranch] = useState('');

  // KYC & Documents
  const [nidNumber, setNidNumber] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [documents, setDocuments] = useState<CustomerDocument[]>([]);

  // Current document being added in documents tab
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<CustomerDocument['type']>('NID Front');
  const [docNotes, setDocNotes] = useState('');
  const [docFile, setDocFile] = useState<{ name: string; size: string; dataUrl: string } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<CustomerDocument | null>(null);

  // Guarantors
  const [guarantor1, setGuarantor1] = useState<CustomerGuarantor>({
    name: '',
    phone: '',
    nid: '',
    relation: '',
    address: '',
    occupation: ''
  });
  const [guarantor2, setGuarantor2] = useState<CustomerGuarantor>({
    name: '',
    phone: '',
    relation: '',
    address: ''
  });

  // CRM & Notes
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [anniversaryDate, setAnniversaryDate] = useState('');
  const [source, setSource] = useState('Walk-in Retail');
  const [assignedSalesperson, setAssignedSalesperson] = useState('Shoyaiv Ahmed');
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [notes, setNotes] = useState('');

  // Initialize or reset form
  useEffect(() => {
    if (customerToEdit) {
      setCustomerId(customerToEdit.customerId || '');
      setName(customerToEdit.name || '');
      setCompany(customerToEdit.company || '');
      setDesignation(customerToEdit.designation || '');
      setCustomerGroup(customerToEdit.customerGroup || 'Retail');
      setStatus(customerToEdit.status || 'Active');
      setAvatarUrl(customerToEdit.avatarUrl || '');

      setPhone(customerToEdit.phone || '');
      setAlternativePhone(customerToEdit.alternativePhone || '');
      setWhatsapp(customerToEdit.whatsapp || '');
      setEmail(customerToEdit.email || '');

      setAddress(customerToEdit.address || '');
      setCity(customerToEdit.city || 'Dhaka');
      setArea(customerToEdit.area || '');
      setDivision(customerToEdit.division || 'Dhaka');
      setPostalCode(customerToEdit.postalCode || '');
      setCountry(customerToEdit.country || 'Bangladesh');
      setIsShippingSameAsBilling(customerToEdit.isShippingSameAsBilling ?? true);
      setShippingAddress(customerToEdit.shippingAddress || '');

      setOpeningBalance(customerToEdit.openingBalance || 0);
      setOpeningBalanceType(customerToEdit.openingBalanceType || 'Receivable (Due)');
      setCreditLimit(customerToEdit.creditLimit || 100000);
      setPaymentTerms(customerToEdit.paymentTerms || 'Immediate');
      setDefaultDiscount(customerToEdit.defaultDiscount || 0);
      setBinTaxNumber(customerToEdit.binTaxNumber || '');
      setTradeLicenseNumber(customerToEdit.tradeLicenseNumber || '');
      setBankName(customerToEdit.bankName || '');
      setBankAccountNo(customerToEdit.bankAccountNo || '');
      setBankBranch(customerToEdit.bankBranch || '');

      setNidNumber(customerToEdit.nidNumber || '');
      setPassportNumber(customerToEdit.passportNumber || '');
      setDocuments(customerToEdit.documents || []);

      setGuarantor1(customerToEdit.guarantor1 || { name: '', phone: '', nid: '', relation: '', address: '', occupation: '' });
      setGuarantor2(customerToEdit.guarantor2 || { name: '', phone: '', relation: '', address: '' });

      setDateOfBirth(customerToEdit.dateOfBirth || '');
      setAnniversaryDate(customerToEdit.anniversaryDate || '');
      setSource(customerToEdit.source || 'Walk-in Retail');
      setAssignedSalesperson(customerToEdit.assignedSalesperson || 'Shoyaiv Ahmed');
      setTags(customerToEdit.tags || []);
      setNotes(customerToEdit.notes || '');
    } else {
      const initialNextId = ERPStore.getNextCustomerId();
      setCustomerId(initialNextId);
      
      // Fetch highest existing customer ID from Firestore upon mounting
      getDocs(collection(db, 'customers')).then(snapshot => {
        if (!snapshot.empty) {
          let maxNum = 1000;
          snapshot.forEach(docSnap => {
            const data = docSnap.data();
            const cid = data.customerId || data.id || '';
            const match = cid.match(/\d+/);
            if (match) {
              const val = parseInt(match[0], 10);
              if (!isNaN(val) && val > maxNum) {
                maxNum = val;
              }
            }
          });
          setCustomerId(`CUST-${maxNum + 1}`);
        }
      }).catch(err => {
        console.warn('[Firestore] Failed to fetch highest customer ID for modal:', err);
      });

      setName('');
      setCompany('');
      setDesignation('');
      setCustomerGroup('Retail');
      setStatus('Active');
      setAvatarUrl('');

      setPhone('');
      setAlternativePhone('');
      setWhatsapp('');
      setEmail('');

      setAddress('');
      setCity('Dhaka');
      setArea('');
      setDivision('Dhaka');
      setPostalCode('');
      setCountry('Bangladesh');
      setIsShippingSameAsBilling(true);
      setShippingAddress('');

      setOpeningBalance(0);
      setOpeningBalanceType('Receivable (Due)');
      setCreditLimit(100000);
      setPaymentTerms('Immediate');
      setDefaultDiscount(0);
      setBinTaxNumber('');
      setTradeLicenseNumber('');
      setBankName('');
      setBankAccountNo('');
      setBankBranch('');

      setNidNumber('');
      setPassportNumber('');
      setDocuments([]);

      setGuarantor1({ name: '', phone: '', nid: '', relation: '', address: '', occupation: '' });
      setGuarantor2({ name: '', phone: '', relation: '', address: '' });

      setDateOfBirth('');
      setAnniversaryDate('');
      setSource('Walk-in Retail');
      setAssignedSalesperson('Shoyaiv Ahmed');
      setTags(['Retail Client']);
      setNotes('');
    }
  }, [customerToEdit, isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const sizeKb = Math.round(file.size / 1024);
      const sizeStr = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
      setDocFile({
        name: file.name,
        size: sizeStr,
        dataUrl: reader.result as string
      });
      if (!docTitle) {
        setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setAvatarUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleAddDocumentToList = () => {
    if (!docTitle.trim()) {
      alert('Please provide a document title (e.g. NID Front Scan).');
      return;
    }

    const newDoc: CustomerDocument = {
      id: 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      title: docTitle,
      type: docType,
      fileName: docFile?.name || `${docTitle.replace(/\s+/g, '_')}.pdf`,
      fileSize: docFile?.size || '1.2 MB',
      fileUrl: docFile?.dataUrl || undefined,
      uploadedAt: new Date().toISOString().split('T')[0],
      notes: docNotes || undefined
    };

    setDocuments(prev => [newDoc, ...prev]);

    // Reset doc input
    setDocTitle('');
    setDocNotes('');
    setDocFile(null);
  };

  const handleRemoveDoc = (id: string) => {
    setDocuments(prev => prev.filter(d => d.id !== id));
  };

  const handleAddTag = () => {
    if (newTagInput.trim() && !tags.includes(newTagInput.trim())) {
      setTags([...tags, newTagInput.trim()]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      alert('Customer Full Name and Primary Phone Number are mandatory.');
      return;
    }

    const finalShippingAddress = isShippingSameAsBilling ? address : shippingAddress;

    const customerPayload = {
      customerId: customerId.trim() || ERPStore.getNextCustomerId(),
      name: name.trim(),
      phone: phone.trim(),
      alternativePhone: alternativePhone.trim() || undefined,
      whatsapp: whatsapp.trim() || undefined,
      email: email.trim(),
      company: company.trim() || undefined,
      designation: designation.trim() || undefined,
      customerGroup,
      status,
      avatarUrl: avatarUrl || undefined,

      address: address.trim(),
      city: city.trim() || 'Dhaka',
      area: area.trim() || undefined,
      division: division.trim() || 'Dhaka',
      postalCode: postalCode.trim() || undefined,
      country: country.trim() || 'Bangladesh',
      isShippingSameAsBilling,
      shippingAddress: finalShippingAddress || undefined,

      openingBalance,
      openingBalanceType,
      creditLimit,
      paymentTerms,
      defaultDiscount,
      binTaxNumber: binTaxNumber.trim() || undefined,
      tradeLicenseNumber: tradeLicenseNumber.trim() || undefined,
      bankName: bankName.trim() || undefined,
      bankAccountNo: bankAccountNo.trim() || undefined,
      bankBranch: bankBranch.trim() || undefined,

      nidNumber: nidNumber.trim() || undefined,
      passportNumber: passportNumber.trim() || undefined,
      documents,

      guarantor1: guarantor1.name ? guarantor1 : undefined,
      guarantor2: guarantor2.name ? guarantor2 : undefined,

      dateOfBirth: dateOfBirth || undefined,
      anniversaryDate: anniversaryDate || undefined,
      source: source || 'Walk-in Retail',
      assignedSalesperson: assignedSalesperson || 'Shoyaiv Ahmed',
      tags,
      notes: notes.trim() || undefined
    };

    let savedRecord: Customer | undefined;
    if (customerToEdit) {
      savedRecord = ERPStore.updateCustomer(customerToEdit.id, customerPayload);
      if (savedRecord) {
        FirestoreSync.syncEntity('customers', savedRecord.id, savedRecord);
        try {
          setDoc(doc(db, 'customers', savedRecord.id), { ...savedRecord, updatedAt: new Date().toISOString() }, { merge: true }).catch(err => console.warn('Firestore direct write warn:', err));
        } catch (fErr) {
          console.warn('Firestore customer update warning:', fErr);
        }
      }
    } else {
      savedRecord = ERPStore.addCustomer(customerPayload);
      if (savedRecord) {
        FirestoreSync.syncEntity('customers', savedRecord.id, savedRecord);
        try {
          setDoc(doc(db, 'customers', savedRecord.id), { ...savedRecord, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, { merge: true }).catch(err => console.warn('Firestore direct write warn:', err));
        } catch (fErr) {
          console.warn('Firestore customer create warning:', fErr);
        }
      }
    }

    onCustomerCreated();
    onClose();
  };

  const presetTags = [
    'Wholesale Dealer',
    'Corporate Client',
    'VIP Member',
    'Apple Reseller',
    'Frequent Buyer',
    'Strict Payer',
    'IMEI Warranty Client',
    'Credit Approved',
    'Furniture Project'
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-500/40 text-blue-400 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {customerToEdit ? 'Edit Customer & KYC Dossier' : 'Add New Customer & KYC Profile'}
              </h3>
              <p className="text-xs text-slate-400">
                Register customer contact info, document attachments, financial limits & references
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick vs Full Mode Toggle */}
            <div className="bg-slate-800 p-0.5 rounded-lg border border-slate-700 hidden sm:flex items-center text-xs">
              <button
                type="button"
                onClick={() => setFormMode('comprehensive')}
                className={`px-3 py-1 rounded-md font-semibold transition-all ${
                  formMode === 'comprehensive'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Full KYC Mode
              </button>
              <button
                type="button"
                onClick={() => setFormMode('quick')}
                className={`px-3 py-1 rounded-md font-semibold transition-all ${
                  formMode === 'quick'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Quick POS
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Last Customer ID Notification Banner */}
        {!customerToEdit && (
          <div className="px-6 py-2.5 bg-gradient-to-r from-amber-50 via-amber-100/60 to-blue-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white px-2 py-0.5 rounded shadow-2xs">
                LAST CUSTOMER ID
              </span>
              <span className="font-mono font-black text-amber-950 bg-amber-200/90 px-2 py-0.5 rounded border border-amber-300">
                {lastCustomer ? (lastCustomer.customerId || lastCustomer.id) : 'None (First Customer)'}
              </span>
              {lastCustomer && (
                <span className="text-amber-900 font-semibold text-[11px]">
                  — {lastCustomer.name} {lastCustomer.phone ? `(${lastCustomer.phone})` : ''}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-800">
              <span className="text-slate-600">Assigned Auto ID:</span>
              <span className="font-mono font-black text-blue-900 bg-blue-100 px-2 py-0.5 rounded border border-blue-300">
                {customerId || nextAutoId}
              </span>
            </div>
          </div>
        )}

        {/* Tab Navigation (Full Mode) */}
        {formMode === 'comprehensive' && (
          <div className="flex items-center gap-1 px-6 border-b border-slate-200 bg-slate-50 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'general'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              General & Contacts
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('address')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'address'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Addresses & Shipping
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('finance')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'finance'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              Financial & Credit
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'documents'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              KYC Documents ({documents.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('guarantors')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'guarantors'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Guarantors & References
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('crm')}
              className={`py-3 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                activeTab === 'crm'
                  ? 'border-blue-600 text-blue-600 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              CRM, Tags & Notes
            </button>
          </div>
        )}

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="flex flex-col grow overflow-hidden">
          <div className="p-6 overflow-y-auto grow space-y-5 text-xs text-slate-700">
            {/* ================= QUICK POS MODE ================= */}
            {formMode === 'quick' && (
              <div className="space-y-4">
                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-blue-800 text-xs flex items-center justify-between">
                  <span className="font-semibold">Quick POS Registration Active</span>
                  <button
                    type="button"
                    onClick={() => setFormMode('comprehensive')}
                    className="font-bold underline text-blue-700 hover:text-blue-900"
                  >
                    Switch to Full KYC Mode
                  </button>
                </div>

                {/* Profile Photo & Camera Capture in Quick POS */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative shadow-inner shrink-0">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        Customer Photo / KYC Portrait
                        {avatarUrl && <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-bold border border-emerald-200">Attached</span>}
                      </h4>
                      <p className="text-[11px] text-slate-500">Take a live photo using camera or upload avatar image</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setIsCameraOpen(true)}
                      className="grow sm:grow-0 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Take Photo (Camera)</span>
                    </button>

                    <label
                      htmlFor="customer-avatar-input-quick"
                      className="grow sm:grow-0 px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-slate-500" />
                      <span>Upload</span>
                    </label>
                    <input
                      type="file"
                      id="customer-avatar-input-quick"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />

                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl('')}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors border border-transparent hover:border-red-200"
                        title="Remove Photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Customer Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rafiqul Islam"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Customer ID / Code *</span>
                      {lastCustomer && (
                        <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                          Last ID: {lastCustomer.customerId || lastCustomer.id}
                        </span>
                      )}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={customerId}
                        onChange={e => setCustomerId(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-bold bg-slate-50 focus:bg-white pr-20"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setCustomerId(ERPStore.getNextCustomerId())}
                        className="absolute right-1.5 top-1.5 px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold rounded-lg border border-blue-200 transition-colors"
                        title="Generate Next Auto ID"
                      >
                        Auto ID
                      </button>
                    </div>
                    {lastCustomer && (
                      <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1 font-medium">
                        <span>Previous Customer:</span>
                        <strong className="text-slate-800">{lastCustomer.name}</strong>
                        <span className="text-amber-800 font-mono font-bold">({lastCustomer.customerId || lastCustomer.id})</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Customer Group / Category
                    </label>
                    <select
                      value={customerGroup}
                      onChange={e => setCustomerGroup(e.target.value as any)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-semibold text-slate-800"
                    >
                      <option value="Retail">Retail Customer</option>
                      <option value="Wholesale">Wholesale Dealer</option>
                      <option value="Corporate">Corporate / B2B Client</option>
                      <option value="VIP">VIP Gold Member</option>
                      <option value="Dealer">Authorized Dealer</option>
                      <option value="Regular">Regular Walk-in</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Primary Phone Number *
                    </label>
                    <input
                      type="text"
                      placeholder="+880 1711-000000"
                      value={phone}
                      onChange={e => {
                        setPhone(e.target.value);
                        if (!whatsapp) setWhatsapp(e.target.value);
                      }}
                      className="w-full p-2.5 border border-slate-300 rounded-xl font-medium"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="customer@email.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">Address</label>
                    <input
                      type="text"
                      placeholder="Shop/House, Road, Area, City"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Opening Balance ({settings.currencySymbol})
                    </label>
                    <input
                      type="number"
                      value={openingBalance}
                      onChange={e => setOpeningBalance(parseFloat(e.target.value) || 0)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Credit Limit ({settings.currencySymbol})
                    </label>
                    <input
                      type="number"
                      value={creditLimit}
                      onChange={e => setCreditLimit(parseFloat(e.target.value) || 0)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl font-bold"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ================= COMPREHENSIVE TAB 1: GENERAL & CONTACTS ================= */}
            {formMode === 'comprehensive' && activeTab === 'general' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Photo / Avatar Uploader & Camera */}
                  <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-xl border border-slate-200 text-center">
                    <div className="w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden mb-2.5 relative group shadow-inner">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <Camera className="w-8 h-8 text-slate-400" />
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCameraOpen(true)}
                        className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white cursor-pointer transition-opacity text-[10px] font-bold gap-1"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Take Photo</span>
                      </button>
                    </div>

                    <div className="flex flex-col gap-1.5 w-full max-w-[170px]">
                      <button
                        type="button"
                        onClick={() => setIsCameraOpen(true)}
                        className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Take Live Photo</span>
                      </button>

                      <div className="flex items-center justify-center gap-2">
                        <label
                          htmlFor="customer-avatar-input"
                          className="text-[10px] font-bold text-slate-600 hover:text-blue-600 underline cursor-pointer"
                        >
                          {avatarUrl ? 'Change File' : 'Upload File'}
                        </label>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl('')}
                            className="text-[10px] font-bold text-red-500 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="file"
                      id="customer-avatar-input"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <p className="text-[9px] text-slate-400 mt-1">Camera or JPG/PNG base64 sync</p>
                  </div>

                  {/* Primary Info */}
                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                        <span>Customer ID / Code *</span>
                        {lastCustomer && (
                          <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                            Last ID: {lastCustomer.customerId || lastCustomer.id}
                          </span>
                        )}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={customerId}
                          onChange={e => setCustomerId(e.target.value)}
                          className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-bold bg-slate-50 focus:bg-white pr-20"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setCustomerId(ERPStore.getNextCustomerId())}
                          className="absolute right-1.5 top-1.5 px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold rounded-lg border border-blue-200 transition-colors"
                          title="Generate Next Auto ID"
                        >
                          Auto ID
                        </button>
                      </div>
                      {lastCustomer && (
                        <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1 font-medium">
                          <span>Previous Customer:</span>
                          <strong className="text-slate-800">{lastCustomer.name}</strong>
                          <span className="text-amber-800 font-mono font-bold">({lastCustomer.customerId || lastCustomer.id})</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Customer Group / Type
                      </label>
                      <select
                        value={customerGroup}
                        onChange={e => setCustomerGroup(e.target.value as any)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                      >
                        <option value="Retail">Retail Customer</option>
                        <option value="Wholesale">Wholesale Dealer</option>
                        <option value="Corporate">Corporate / B2B Client</option>
                        <option value="VIP">VIP Gold Member</option>
                        <option value="Dealer">Authorized Dealer</option>
                        <option value="Regular">Regular Walk-in</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Customer Full Name *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Rafiqul Islam"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Company & Designation */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Organization / Business / Shop Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Islam Electronics Traders Ltd."
                      value={company}
                      onChange={e => setCompany(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Designation / Role
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Managing Director / Owner"
                      value={designation}
                      onChange={e => setDesignation(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>
                </div>

                {/* Contact numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Primary Mobile Phone *
                    </label>
                    <input
                      type="text"
                      placeholder="+880 1819-123456"
                      value={phone}
                      onChange={e => {
                        setPhone(e.target.value);
                        if (!whatsapp) setWhatsapp(e.target.value);
                      }}
                      className="w-full p-2.5 border border-slate-300 rounded-xl font-bold"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-slate-700">
                        WhatsApp Number
                      </label>
                      {phone && whatsapp !== phone && (
                        <button
                          type="button"
                          onClick={() => setWhatsapp(phone)}
                          className="text-[10px] text-emerald-600 font-bold hover:underline"
                        >
                          Same as phone
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="+880 1819-123456"
                      value={whatsapp}
                      onChange={e => setWhatsapp(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl font-medium text-emerald-700"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Alternative Phone
                    </label>
                    <input
                      type="text"
                      placeholder="+880 1711-223344"
                      value={alternativePhone}
                      onChange={e => setAlternativePhone(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="rafiq@gmail.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Account Status
                    </label>
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value as any)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                    >
                      <option value="Active">Active (Good Standing)</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Blocked">Blocked / Blacklisted</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ================= COMPREHENSIVE TAB 2: ADDRESSES & SHIPPING ================= */}
            {formMode === 'comprehensive' && activeTab === 'address' && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    Billing / Registered Physical Address
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Street Address / Holding / Road / Flat
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. House #42, Road #7, Block-C"
                        value={address}
                        onChange={e => setAddress(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Area / Thana / Sub-district
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Dhanmondi / Mirpur / Banani"
                        value={area}
                        onChange={e => setArea(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        City / District
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Dhaka"
                        value={city}
                        onChange={e => setCity(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Division / State
                      </label>
                      <select
                        value={division}
                        onChange={e => setDivision(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
                      >
                        <option value="Dhaka">Dhaka</option>
                        <option value="Chattogram">Chattogram</option>
                        <option value="Sylhet">Sylhet</option>
                        <option value="Rajshahi">Rajshahi</option>
                        <option value="Khulna">Khulna</option>
                        <option value="Barishal">Barishal</option>
                        <option value="Rangpur">Rangpur</option>
                        <option value="Mymensingh">Mymensingh</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Postal / ZIP Code
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 1205"
                        value={postalCode}
                        onChange={e => setPostalCode(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Separate Shipping Address */}
                <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Building className="w-4 h-4 text-emerald-600" />
                      Delivery / Shipping Destination
                    </h4>
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={isShippingSameAsBilling}
                        onChange={e => setIsShippingSameAsBilling(e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                      />
                      <span>Same as Billing Address</span>
                    </label>
                  </div>

                  {!isShippingSameAsBilling && (
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Custom Shipping / Warehouse Address
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Specify destination delivery address or warehouse depot..."
                        value={shippingAddress}
                        onChange={e => setShippingAddress(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= COMPREHENSIVE TAB 3: FINANCIAL & CREDIT ================= */}
            {formMode === 'comprehensive' && activeTab === 'finance' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Opening Balance */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-blue-600" />
                      Opening Balance Ledger
                    </h4>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Opening Balance ({settings.currencySymbol})
                      </label>
                      <input
                        type="number"
                        value={openingBalance}
                        onChange={e => setOpeningBalance(parseFloat(e.target.value) || 0)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Balance Classification
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setOpeningBalanceType('Receivable (Due)')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                            openingBalanceType === 'Receivable (Due)'
                              ? 'bg-red-50 border-red-300 text-red-700 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          Receivable (Customer Due)
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpeningBalanceType('Payable (Advance)')}
                          className={`py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                            openingBalanceType === 'Payable (Advance)'
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700 shadow-2xs'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          Payable (Advance Deposit)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Credit Terms */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Credit Limits & Payment Terms
                    </h4>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Approved Maximum Credit Limit ({settings.currencySymbol})
                      </label>
                      <input
                        type="number"
                        value={creditLimit}
                        onChange={e => setCreditLimit(parseFloat(e.target.value) || 0)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-bold text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Payment Terms
                        </label>
                        <select
                          value={paymentTerms}
                          onChange={e => setPaymentTerms(e.target.value)}
                          className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                        >
                          <option value="Immediate">Immediate / Cash</option>
                          <option value="7 Days">Net 7 Days</option>
                          <option value="15 Days">Net 15 Days</option>
                          <option value="30 Days">Net 30 Days</option>
                          <option value="60 Days">Net 60 Days</option>
                          <option value="EMI / Installment">EMI / Installments</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Special Discount (%)
                        </label>
                        <input
                          type="number"
                          placeholder="0"
                          value={defaultDiscount}
                          onChange={e => setDefaultDiscount(parseFloat(e.target.value) || 0)}
                          className="w-full p-2.5 border border-slate-300 rounded-xl font-bold text-emerald-700"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tax & Bank Details */}
                <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-purple-600" />
                    Tax Registration & Bank Account Information
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Tax / VAT / BIN Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 001928374-0101"
                        value={binTaxNumber}
                        onChange={e => setBinTaxNumber(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-medium"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Trade License Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. TRAD/DNCC/092144"
                        value={tradeLicenseNumber}
                        onChange={e => setTradeLicenseNumber(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-medium"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Customer's Bank Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. BRAC Bank PLC / Islami Bank"
                        value={bankName}
                        onChange={e => setBankName(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-medium"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Bank Account Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 15012099881122"
                        value={bankAccountNo}
                        onChange={e => setBankAccountNo(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-medium"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Bank Branch & Routing Info
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Dhanmondi Branch, Dhaka"
                        value={bankBranch}
                        onChange={e => setBankBranch(e.target.value)}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= COMPREHENSIVE TAB 4: KYC DOCUMENTS ================= */}
            {formMode === 'comprehensive' && activeTab === 'documents' && (
              <div className="space-y-4">
                {/* Identification Numbers */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      National ID (NID) / Smart Card Number *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 19842691234567890"
                      value={nidNumber}
                      onChange={e => setNidNumber(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Passport / Driving License Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. EG0987654 / DL-DH-8921"
                      value={passportNumber}
                      onChange={e => setPassportNumber(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl font-mono font-medium bg-white"
                    />
                  </div>
                </div>

                {/* Document Attachments Creator */}
                <div className="p-4 bg-white rounded-xl border-2 border-blue-100 space-y-3">
                  <h4 className="font-bold text-blue-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Plus className="w-4 h-4 text-blue-600" />
                    Attach New KYC Document / Image File
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Document Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. National Smart NID Card (Front & Back)"
                        value={docTitle}
                        onChange={e => setDocTitle(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Document Type
                      </label>
                      <select
                        value={docType}
                        onChange={e => setDocType(e.target.value as any)}
                        className="w-full p-2 border border-slate-300 rounded-xl bg-white"
                      >
                        <option value="NID Front">National ID (Front)</option>
                        <option value="NID Back">National ID (Back)</option>
                        <option value="Trade License">Trade License Certificate</option>
                        <option value="Passport">Passport Copy</option>
                        <option value="Driving License">Driving License</option>
                        <option value="Bank Cheque">Signed Security Cheque</option>
                        <option value="Photo / Avatar">Customer Photograph</option>
                        <option value="Warranty / Contract Agreement">EMI / Sales Agreement</option>
                        <option value="Tax / BIN Certificate">Tax / BIN Certificate</option>
                        <option value="Other Document">Other Document</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <div className="border border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-3 bg-slate-50 text-center cursor-pointer transition-colors">
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={handleFileUpload}
                          className="hidden"
                          id="modal-doc-file-input"
                        />
                        <label htmlFor="modal-doc-file-input" className="cursor-pointer block">
                          {docFile ? (
                            <div className="flex items-center justify-center gap-2">
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              <span className="font-bold text-slate-800">{docFile.name}</span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                ({docFile.size})
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-center gap-2 text-slate-600">
                              <Upload className="w-4 h-4 text-blue-600" />
                              <span className="font-semibold text-blue-600 hover:underline">
                                Choose image or document file
                              </span>
                              <span className="text-slate-400">(JPG, PNG, PDF up to 10MB)</span>
                            </div>
                          )}
                        </label>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Internal verification notes (optional)..."
                        value={docNotes}
                        onChange={e => setDocNotes(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded-xl text-xs"
                      />
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={handleAddDocumentToList}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <Plus className="w-4 h-4" /> Add to Customer Dossier
                      </button>
                    </div>
                  </div>
                </div>

                {/* Attached Documents List */}
                <div className="space-y-2">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Attached KYC Documents ({documents.length})
                  </h4>

                  {documents.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {documents.map(doc => (
                        <div
                          key={doc.id}
                          className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="truncate">
                              <p className="font-bold text-slate-900 truncate">{doc.title}</p>
                              <p className="text-[10px] text-slate-400">
                                <span className="font-semibold text-blue-700">{doc.type}</span> •{' '}
                                {doc.fileName} {doc.fileSize ? `(${doc.fileSize})` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {doc.fileUrl && (
                              <button
                                type="button"
                                onClick={() => setPreviewDoc(doc)}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-50 rounded-lg"
                                title="Preview Document"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveDoc(doc.id)}
                              className="p-1.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Remove Document"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300 text-slate-400">
                      <p>No documents attached yet.</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Add NID front/back, trade license, or passport photos above
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= COMPREHENSIVE TAB 5: GUARANTORS & REFERENCES ================= */}
            {formMode === 'comprehensive' && activeTab === 'guarantors' && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Primary Guarantor / Reference 1 (Required for Credit / EMI Sales)
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Guarantor Full Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Mohammad Shahidul Islam"
                        value={guarantor1.name}
                        onChange={e => setGuarantor1({ ...guarantor1, name: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Relation to Customer
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Brother / Business Partner / Father"
                        value={guarantor1.relation}
                        onChange={e => setGuarantor1({ ...guarantor1, relation: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Guarantor Mobile Phone
                      </label>
                      <input
                        type="text"
                        placeholder="+880 1715-998877"
                        value={guarantor1.phone}
                        onChange={e => setGuarantor1({ ...guarantor1, phone: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-bold text-blue-700"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Guarantor NID Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 19792695544332211"
                        value={guarantor1.nid}
                        onChange={e => setGuarantor1({ ...guarantor1, nid: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Occupation / Business
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Importer & Trader"
                        value={guarantor1.occupation}
                        onChange={e => setGuarantor1({ ...guarantor1, occupation: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Guarantor Address
                      </label>
                      <input
                        type="text"
                        placeholder="House/Road, City"
                        value={guarantor1.address}
                        onChange={e => setGuarantor1({ ...guarantor1, address: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Guarantor 2 */}
                <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-purple-600" />
                    Secondary Reference / Guarantor 2 (Optional)
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Reference Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Engr. Kawsar Ahmed"
                        value={guarantor2.name}
                        onChange={e => setGuarantor2({ ...guarantor2, name: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-medium"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Relationship
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Managing Director / Friend"
                        value={guarantor2.relation}
                        onChange={e => setGuarantor2({ ...guarantor2, relation: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Contact Phone
                      </label>
                      <input
                        type="text"
                        placeholder="+880 1819-332211"
                        value={guarantor2.phone}
                        onChange={e => setGuarantor2({ ...guarantor2, phone: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl font-bold text-blue-700"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block font-semibold text-slate-700 mb-1">
                        Address / Location
                      </label>
                      <input
                        type="text"
                        placeholder="Sector 3, Uttara, Dhaka"
                        value={guarantor2.address}
                        onChange={e => setGuarantor2({ ...guarantor2, address: e.target.value })}
                        className="w-full p-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= COMPREHENSIVE TAB 6: CRM, DATES & NOTES ================= */}
            {formMode === 'comprehensive' && activeTab === 'crm' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Important Dates & Source */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-purple-600" />
                      Important Dates & Lead Source
                    </h4>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={dateOfBirth}
                          onChange={e => setDateOfBirth(e.target.value)}
                          className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Anniversary Date
                        </label>
                        <input
                          type="date"
                          value={anniversaryDate}
                          onChange={e => setAnniversaryDate(e.target.value)}
                          className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Acquisition Source
                        </label>
                        <select
                          value={source}
                          onChange={e => setSource(e.target.value)}
                          className="w-full p-2.5 border border-slate-300 rounded-xl bg-white"
                        >
                          <option value="Walk-in Retail">Walk-in Retail</option>
                          <option value="Facebook / Social Media">Facebook / Social Media</option>
                          <option value="Google Search">Google Search</option>
                          <option value="Client Referral">Client Referral</option>
                          <option value="Corporate Enquiry">Corporate Enquiry</option>
                          <option value="Trade Exhibition">Trade Exhibition</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Assigned Sales Executive
                        </label>
                        <input
                          type="text"
                          value={assignedSalesperson}
                          onChange={e => setAssignedSalesperson(e.target.value)}
                          className="w-full p-2.5 border border-slate-300 rounded-xl bg-white font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Customer Tags & Badges */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                      <Tag className="w-4 h-4 text-blue-600" />
                      Customer Tags & Classification
                    </h4>

                    {/* Tag input */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Add custom tag (e.g. VIP Dealer)..."
                        value={newTagInput}
                        onChange={e => setNewTagInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddTag();
                          }
                        }}
                        className="w-full p-2 border border-slate-300 rounded-xl bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleAddTag}
                        className="px-3 py-2 bg-blue-600 text-white rounded-xl font-bold shrink-0 text-xs"
                      >
                        Add
                      </button>
                    </div>

                    {/* Active tags */}
                    <div className="flex flex-wrap gap-1.5 min-h-[36px]">
                      {tags.map((tg, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 bg-blue-100 text-blue-800 rounded-lg font-bold text-[11px] flex items-center gap-1"
                        >
                          #{tg}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tg)}
                            className="text-blue-500 hover:text-red-600"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>

                    {/* Preset tag suggestions */}
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                        Suggested Badges
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {presetTags.map(pt => (
                          <button
                            key={pt}
                            type="button"
                            onClick={() => {
                              if (!tags.includes(pt)) setTags([...tags, pt]);
                            }}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-all ${
                              tags.includes(pt)
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400'
                            }`}
                          >
                            +{pt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Internal Notes */}
                <div className="p-4 bg-white rounded-xl border border-slate-200">
                  <label className="block font-bold text-slate-900 text-xs uppercase tracking-wider mb-1">
                    Special Customer Notes & Ledger Instructions
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter any special discount agreements, favorite product series, delivery instructions or credit history..."
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="w-full p-2.5 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Form Action Footer */}
          <div className="px-6 py-4 bg-slate-100 border-t border-slate-200 flex items-center justify-between shrink-0">
            <div className="text-[11px] text-slate-500">
              * Indicates required fields. Customer records persist locally & sync to backups.
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-200 rounded-xl font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {customerToEdit ? 'Update Customer' : 'Save Customer & KYC Profile'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h4 className="font-bold text-sm">{previewDoc.title}</h4>
              <button
                onClick={() => setPreviewDoc(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 bg-slate-50 flex items-center justify-center min-h-[250px]">
              {previewDoc.fileUrl ? (
                <img
                  src={previewDoc.fileUrl}
                  alt={previewDoc.title}
                  className="max-h-[350px] max-w-full rounded-xl object-contain shadow-md"
                />
              ) : (
                <div className="text-center p-6 bg-white rounded-xl border border-slate-200 max-w-sm">
                  <FileText className="w-12 h-12 text-blue-500 mx-auto mb-2" />
                  <h5 className="font-bold text-slate-800 text-xs">{previewDoc.fileName}</h5>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Document attached in customer dossier
                  </p>
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-white border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-1.5 bg-slate-800 text-white rounded-lg font-bold text-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
      {/* CAMERA PHOTO MODAL */}
      <CustomerPhotoCameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(base64Img) => setAvatarUrl(base64Img)}
        customerName={name}
      />
    </div>
  );
};
