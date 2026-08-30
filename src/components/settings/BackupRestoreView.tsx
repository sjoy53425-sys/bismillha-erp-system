import React, { useState, useEffect } from 'react';
import {
  Database,
  Save,
  Download,
  Upload,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  RotateCcw,
  ShieldCheck,
  HardDrive,
  FileJson,
  Calendar,
  Cloud,
  CloudUpload,
  CloudDownload,
  Lock,
  Key,
  KeyRound,
  Eye,
  EyeOff,
  Server,
  Check,
  ExternalLink,
  ShieldAlert,
  Radio,
  FileLock2,
  Copy,
  Sparkles,
  Edit3,
  CheckCheck,
  FileText
} from 'lucide-react';
import { ERPStore } from '../../db/dataStore';
import {
  BackupSnapshot,
  BackupScheduleConfig,
  CloudSyncConfig,
  CloudSnapshotSummary,
  EncryptedCloudPayload,
  SystemBackupCredentials
} from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { CloudSyncService, decryptDatabasePayload } from '../../utils/cloudSyncService';
import { ResetDatabaseModal } from '../common/ResetDatabaseModal';
import { FirestoreSync } from '../../services/firestoreSyncService';

export const BackupRestoreView: React.FC = () => {
  const { language } = useLanguage();
  const isBN = language === 'BN';

  // Active Main Tab: 'local' | 'cloud'
  const [activeTab, setActiveTab] = useState<'local' | 'cloud'>('cloud');
  const [showResetDbModal, setShowResetDbModal] = useState(false);
  const [showHardResetModal, setShowHardResetModal] = useState(false);
  const [hardResetConfirmText, setHardResetConfirmText] = useState('');
  const [isHardResetting, setIsHardResetting] = useState(false);

  const handleHardReset = async () => {
    if (hardResetConfirmText !== 'HARD RESET') return;
    setIsHardResetting(true);
    try {
      const res = await FirestoreSync.hardResetFirestore();
      if (res.success) {
        setSnapshots(ERPStore.getBackupSnapshots());
        setCloudConfig(ERPStore.getCloudSyncConfig());
        setSuccessNotice(isBN ? 'হার্ড রিসেট সফল হয়েছে। সমস্ত ফায়ারস্টোর কালেকশন ও লোকাল ডেটা মুছে ফেলা হয়েছে।' : res.message);
        setShowHardResetModal(false);
        setHardResetConfirmText('');
        setTimeout(() => setSuccessNotice(null), 5000);
      } else {
        setErrorNotice(res.message);
        setTimeout(() => setErrorNotice(null), 5000);
      }
    } catch (e: any) {
      setErrorNotice(e?.message || 'Hard reset failed');
      setTimeout(() => setErrorNotice(null), 5000);
    } finally {
      setIsHardResetting(false);
    }
  };

  const [isBackingUpFirestore, setIsBackingUpFirestore] = useState(false);
  const [isRestoringFile, setIsRestoringFile] = useState(false);

  const handleBackupFirestoreJSON = async () => {
    setIsBackingUpFirestore(true);
    try {
      const res = await FirestoreSync.backupFirestoreToJSON(customLabel.trim() || undefined);
      if (res.success) {
        setSnapshots(ERPStore.getBackupSnapshots());
        setCustomLabel('');
        setSuccessNotice(
          isBN
            ? 'লাইভ ফায়ারস্টোর ডেটা সফলভাবে ব্যাকআপ হয়ে ফাইল ডাউনলোড হয়েছে ও ব্রাউজার স্টোরেজে সংরক্ষিত হয়েছে!'
            : 'Live Firestore data successfully backed up to JSON file and browser storage snapshot!'
        );
        setTimeout(() => setSuccessNotice(null), 5000);
      } else {
        setErrorNotice(res.message);
        setTimeout(() => setErrorNotice(null), 5000);
      }
    } catch (e: any) {
      setErrorNotice(e?.message || 'Firestore backup failed');
      setTimeout(() => setErrorNotice(null), 5000);
    } finally {
      setIsBackingUpFirestore(false);
    }
  };

  // System Backup Credentials state
  const [systemCredentials, setSystemCredentials] = useState<SystemBackupCredentials | undefined>(() =>
    ERPStore.getSystemBackupCredentials()
  );
  const [showCredsPassword, setShowCredsPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isGeneratingCreds, setIsGeneratingCreds] = useState(false);
  const [isEditingCreds, setIsEditingCreds] = useState(false);
  const [customBackupId, setCustomBackupId] = useState('');
  const [customPassword, setCustomPassword] = useState('');

  // Local Backups state
  const [config, setConfig] = useState<BackupScheduleConfig>(() => ERPStore.getBackupConfig());
  const [snapshots, setSnapshots] = useState<BackupSnapshot[]>(() => ERPStore.getBackupSnapshots());
  const [customLabel, setCustomLabel] = useState('');
  const [isCreatingSnapshot, setIsCreatingSnapshot] = useState(false);
  const [isRestoringId, setIsRestoringId] = useState<string | null>(null);

  // Cloud Sync state
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() => ERPStore.getCloudSyncConfig());
  const [cloudSnapshots, setCloudSnapshots] = useState<CloudSnapshotSummary[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [isSyncingToCloud, setIsSyncingToCloud] = useState(false);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [cloudTestResult, setCloudTestResult] = useState<{ success: boolean; message: string; latencyMs?: number } | null>(null);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [showEncryptionPassword, setShowEncryptionPassword] = useState(false);
  const [cloudSnapshotLabel, setCloudSnapshotLabel] = useState('');
  const [isRestoringCloudId, setIsRestoringCloudId] = useState<string | null>(null);

  // Restore with Password Prompt Modal / inline state
  const [passwordPromptForId, setPasswordPromptForId] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState('');

  // Encrypted file upload state
  const [encryptedFileContent, setEncryptedFileContent] = useState<string | null>(null);
  const [encryptedFilePreview, setEncryptedFilePreview] = useState<EncryptedCloudPayload | null>(null);
  const [encryptedFilePassword, setEncryptedFilePassword] = useState('');
  const [isDecryptingLocalFile, setIsDecryptingLocalFile] = useState(false);

  // Plain File import state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<any | null>(null);

  // Notices
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Load cloud snapshots
  const loadCloudSnapshots = async () => {
    setIsLoadingCloud(true);
    try {
      const items = await ERPStore.getCloudSnapshots();
      setCloudSnapshots(items);
    } catch (e: any) {
      console.error('Error fetching cloud snapshots:', e);
    } finally {
      setIsLoadingCloud(false);
    }
  };

  useEffect(() => {
    const refresh = () => {
      setSystemCredentials(ERPStore.getSystemBackupCredentials());
      setConfig(ERPStore.getBackupConfig());
      setSnapshots(ERPStore.getBackupSnapshots());
      setCloudConfig(ERPStore.getCloudSyncConfig());
      loadCloudSnapshots();
    };
    refresh();
    window.addEventListener('erp_database_updated', refresh);
    return () => window.removeEventListener('erp_database_updated', refresh);
  }, []);

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleGenerateCredentials = (force: boolean = false) => {
    if (
      force &&
      systemCredentials?.backupId &&
      !window.confirm(
        isBN
          ? 'আপনি কি নতুন ব্যাকআপ আইডি ও মাস্টার পাসওয়ার্ড তৈরি করতে চান? পূর্বের এনক্রিপ্টেড ব্যাকআপ ডিক্রিপ্ট করতে পূর্বের পাসওয়ার্ড প্রয়োজন হবে।'
          : 'Generate new Backup Credentials? Any previously encrypted backup snapshots will still require the password they were encrypted with.'
      )
    ) {
      return;
    }

    setIsGeneratingCreds(true);
    try {
      const creds = ERPStore.generateSystemBackupCredentials(force);
      setSystemCredentials(creds);
      setCloudConfig(ERPStore.getCloudSyncConfig());
      setSuccessNotice(
        isBN
          ? 'নতুন সিস্টেম ব্যাকআপ আইডি ও মাস্টার পাসওয়ার্ড তৈরি হয়েছে ও মেটাডেটায় সংরক্ষিত হয়েছে!'
          : 'New System Backup ID & Master Password generated and saved to ERP metadata!'
      );
    } catch (err: any) {
      setErrorNotice(err?.message || 'Failed to generate credentials');
    } finally {
      setIsGeneratingCreds(false);
      setTimeout(() => setSuccessNotice(null), 4000);
    }
  };

  const handleStartEditingCreds = () => {
    if (systemCredentials) {
      setCustomBackupId(systemCredentials.backupId);
      setCustomPassword(systemCredentials.password);
    } else {
      setCustomBackupId(`BISMILLAH-BCK-2026-${Math.floor(100000 + Math.random() * 900000)}`);
      setCustomPassword('Bismillah@SecureBackup2026!');
    }
    setIsEditingCreds(true);
  };

  const handleSaveCustomCreds = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customBackupId.trim() || !customPassword.trim()) {
      setErrorNotice(isBN ? 'ব্যাকআপ আইডি ও পাসওয়ার্ড খালি রাখা যাবে না।' : 'Backup ID and Password cannot be empty.');
      return;
    }

    const updated = ERPStore.updateSystemBackupCredentials({
      backupId: customBackupId.trim(),
      password: customPassword.trim()
    });
    setSystemCredentials(updated);
    setCloudConfig(ERPStore.getCloudSyncConfig());
    setIsEditingCreds(false);
    setSuccessNotice(
      isBN
        ? 'কাস্টম ব্যাকআপ আইডি ও পাসওয়ার্ড সফলভাবে সংরক্ষিত হয়েছে!'
        : 'Custom Backup Credentials updated and saved in system metadata!'
    );
    setTimeout(() => setSuccessNotice(null), 4000);
  };

  const handleDownloadKeyfile = () => {
    if (!systemCredentials) return;
    const text = `======================================================================
BISMILLAH TELECOM & ELECTRONICS ERP - SYSTEM BACKUP CREDENTIALS
======================================================================
Company: Bismillah Electronics & Furniture
Backup Access ID: ${systemCredentials.backupId}
Master Encryption Password: ${systemCredentials.password}
Generated At: ${systemCredentials.generatedAt}
Last Rotated: ${systemCredentials.lastRotatedAt || systemCredentials.generatedAt}
Encryption Algorithm: AES-256-GCM (PBKDF2 100,000 SHA-256 iterations)
SHA-256 Fingerprint: ${systemCredentials.fingerprintSha256 || 'N/A'}
Note: ${systemCredentials.note || 'Master Enterprise ERP Backup & Encrypted Vault Key'}
======================================================================
IMPORTANT SECURITY NOTICE:
1. Keep this credential file in a secure, encrypted offline location.
2. If you upload encrypted snapshots to remote cloud storage, this master
   password is required to decrypt and restore the database.
======================================================================`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bismillah_erp_backup_credentials_${systemCredentials.backupId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyFullCredentials = () => {
    if (!systemCredentials) return;
    const text = `Backup ID: ${systemCredentials.backupId}\nMaster Password: ${systemCredentials.password}\nGenerated: ${systemCredentials.generatedAt}`;
    handleCopy(text, 'full');
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    ERPStore.updateBackupConfig(config);
    setSuccessNotice(
      isBN
        ? 'স্বয়ংক্রিয় ব্যাকআপ কনফিগারেশন সফলভাবে সংরক্ষিত হয়েছে!'
        : 'Automatic backup schedule updated successfully!'
    );
    setTimeout(() => setSuccessNotice(null), 4000);
  };

  const handleSaveCloudConfig = (e: React.FormEvent) => {
    e.preventDefault();
    ERPStore.updateCloudSyncConfig(cloudConfig);
    setSuccessNotice(
      isBN
        ? 'ক্লাউড স্টোরেজ বাকেট কনফিগারেশন সফলভাবে সংরক্ষিত হয়েছে!'
        : 'Cloud Storage Bucket settings updated successfully!'
    );
    setTimeout(() => setSuccessNotice(null), 4000);
  };

  const handleTestCloudConnection = async () => {
    setIsTestingConnection(true);
    setCloudTestResult(null);
    try {
      const res = await ERPStore.testCloudBucketConnection();
      setCloudTestResult(res);
    } catch (e: any) {
      setCloudTestResult({
        success: false,
        message: e?.message || 'Connection test failed'
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  const handleSyncNowToCloud = async () => {
    if (!cloudConfig.encryptionPassword && !passwordInput) {
      setErrorNotice(
        isBN
          ? 'ক্লাউডে আপলোড করার পূর্বে অনুগ্রহ করে মাস্টার এনক্রিপশন পাসওয়ার্ড নির্ধারণ করুন।'
          : 'Please specify a master encryption password before uploading to cloud.'
      );
      setTimeout(() => setErrorNotice(null), 4000);
      return;
    }

    setIsSyncingToCloud(true);
    setErrorNotice(null);
    try {
      const label = cloudSnapshotLabel.trim() || undefined;
      const res = await ERPStore.uploadEncryptedSnapshotToCloud(label, passwordInput || undefined);
      if (res.success) {
        setSuccessNotice(
          isBN
            ? `AES-256 এনক্রিপ্ট করা ডেটাবেজ স্ন্যাপশট ক্লাউড বাকেট "${cloudConfig.bucketName}"-এ সফলভাবে আপলোড হয়েছে!`
            : `Encrypted snapshot successfully uploaded to bucket "${cloudConfig.bucketName}"!`
        );
        setCloudSnapshotLabel('');
        setPasswordInput('');
        await loadCloudSnapshots();
      } else {
        setErrorNotice(res.message);
      }
    } catch (e: any) {
      setErrorNotice(e?.message || 'Cloud sync failed');
    } finally {
      setIsSyncingToCloud(false);
      setTimeout(() => setSuccessNotice(null), 5000);
      setTimeout(() => setErrorNotice(null), 5000);
    }
  };

  const handleRestoreCloudSnapshot = async (id: string, snap: CloudSnapshotSummary) => {
    const passwordToUse = cloudConfig.encryptionPassword || passwordInput;
    if (!passwordToUse) {
      setPasswordPromptForId(id);
      return;
    }

    if (
      !window.confirm(
        isBN
          ? `আপনি কি ক্লাউড বাকেট থেকে "${snap.label}" স্ন্যাপশট রিস্টোর করতে চান? বর্তমান লাইভ ডেটাবেজ আপডেট হবে।`
          : `Decrypt and restore database from cloud snapshot "${snap.label}"? Live database will be updated.`
      )
    ) {
      return;
    }

    setIsRestoringCloudId(id);
    try {
      const res = await ERPStore.restoreFromCloudSnapshot(id, passwordToUse);
      if (res.success) {
        setSuccessNotice(res.message);
        setPasswordPromptForId(null);
        setPasswordInput('');
      } else {
        setErrorNotice(res.message);
      }
    } catch (e: any) {
      setErrorNotice(e?.message || 'Cloud restore failed');
    } finally {
      setIsRestoringCloudId(null);
      setTimeout(() => setSuccessNotice(null), 5000);
      setTimeout(() => setErrorNotice(null), 5000);
    }
  };

  const handleDeleteCloudSnapshot = async (id: string) => {
    if (
      !window.confirm(
        isBN
          ? 'আপনি কি নিশ্চিত যে এই রিমোট ক্লাউড স্ন্যাপশটটি বাকেট থেকে মুছে ফেলতে চান?'
          : 'Are you sure you want to delete this encrypted snapshot from the cloud bucket?'
      )
    ) {
      return;
    }

    await ERPStore.deleteCloudSnapshot(id);
    await loadCloudSnapshots();
    setSuccessNotice(isBN ? 'ক্লাউড স্ন্যাপশট মুছে ফেলা হয়েছে।' : 'Cloud snapshot deleted from bucket.');
    setTimeout(() => setSuccessNotice(null), 3000);
  };

  const handleCreateManualSnapshot = () => {
    setIsCreatingSnapshot(true);
    setTimeout(() => {
      ERPStore.createBackupSnapshot(customLabel.trim() || undefined, false);
      setCustomLabel('');
      setIsCreatingSnapshot(false);
      setSuccessNotice(
        isBN
          ? 'নতুন সিস্টেম ব্যাকআপ স্ন্যাপশট সফলভাবে তৈরি হয়েছে!'
          : 'New manual backup snapshot created and saved!'
      );
      setTimeout(() => setSuccessNotice(null), 4000);
    }, 400);
  };

  const handleDownloadCurrentDB = () => {
    ERPStore.downloadBackupFile();
    setSuccessNotice(
      isBN ? 'সিস্টেম ডেটাবেজ ফাইল (.json) ডাউনলোড হয়েছে।' : 'Database backup file downloaded to your device.'
    );
    setTimeout(() => setSuccessNotice(null), 4000);
  };

  const handleRestoreSnapshot = (id: string, label: string) => {
    if (
      !window.confirm(
        isBN
          ? `আপনি কি "${label}" ব্যাকআপ থেকে ডেটা রিস্টোর করতে চান? বর্তমান অনির্ধারিত পরিবর্তন প্রতিস্থাপিত হবে।`
          : `Are you sure you want to restore database from "${label}"? Current state will be replaced with this snapshot.`
      )
    ) {
      return;
    }

    setIsRestoringId(id);
    setTimeout(() => {
      const result = ERPStore.restoreFromSnapshot(id);
      setIsRestoringId(null);
      if (result.success) {
        setSuccessNotice(result.message);
      } else {
        setErrorNotice(result.message);
      }
      setTimeout(() => {
        setSuccessNotice(null);
        setErrorNotice(null);
      }, 5000);
    }, 500);
  };

  const handleDeleteSnapshot = (id: string) => {
    ERPStore.deleteBackupSnapshot(id);
    setSuccessNotice(isBN ? 'ব্যাকআপ স্ন্যাপশট মুছে ফেলা হয়েছে।' : 'Snapshot deleted.');
    setTimeout(() => setSuccessNotice(null), 3000);
  };

  // Encrypted file change
  const handleEncryptedFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const text = event.target?.result as string;
        setEncryptedFileContent(text);
        const parsed: EncryptedCloudPayload = JSON.parse(text);
        if (!parsed.ciphertext || !parsed.salt || !parsed.iv) {
          throw new Error('Not a valid AES-256 encrypted file');
        }
        setEncryptedFilePreview(parsed);
        setErrorNotice(null);
      } catch (err) {
        setErrorNotice(isBN ? 'অবৈধ এনক্রিপ্টেড (.enc.json) ফাইল।' : 'Invalid encrypted (.enc.json) file structure.');
        setEncryptedFilePreview(null);
        setEncryptedFileContent(null);
      }
    };
    reader.readAsText(file);
  };

  const handleDecryptAndRestoreEncryptedFile = async () => {
    if (!encryptedFilePreview || !encryptedFilePassword) {
      setErrorNotice(isBN ? 'অনুগ্রহ করে এনক্রিপশন পাসওয়ার্ড প্রদান করুন।' : 'Please enter master decryption password.');
      return;
    }

    setIsDecryptingLocalFile(true);
    setErrorNotice(null);
    try {
      const plainJson = await decryptDatabasePayload(encryptedFilePreview, encryptedFilePassword);
      const res = ERPStore.importDatabaseJSON(plainJson);
      if (res.success) {
        setSuccessNotice(
          isBN
            ? `এনক্রিপ্ট করা ফাইল থেকে সফলভাবে ডেটাবেজ ডিক্রিপ্ট ও রিস্টোর হয়েছে (${res.counts.products} পণ্য, ${res.counts.sales} বিল)।`
            : `Encrypted file successfully decrypted & restored (${res.counts.products} products, ${res.counts.sales} sales).`
        );
        setEncryptedFilePreview(null);
        setEncryptedFileContent(null);
        setEncryptedFilePassword('');
      } else {
        setErrorNotice(res.error || 'Failed to apply decrypted data');
      }
    } catch (e: any) {
      setErrorNotice(e?.message || 'Decryption failed. Please check your password.');
    } finally {
      setIsDecryptingLocalFile(false);
      setTimeout(() => {
        setSuccessNotice(null);
        setErrorNotice(null);
      }, 5000);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const text = event.target?.result as string;
        setFileContent(text);
        const parsed = JSON.parse(text);
        setParsedPreview({
          products: parsed.products?.length || 0,
          customers: parsed.customers?.length || 0,
          sales: parsed.saleInvoices?.length || 0,
          purchases: parsed.purchaseInvoices?.length || 0,
          accounts: parsed.accounts?.length || 0,
          date: parsed.settings?.companyName ? `Company: ${parsed.settings.companyName}` : 'Valid Backup'
        });
        setErrorNotice(null);
      } catch (err) {
        setErrorNotice(isBN ? 'অবৈধ JSON ব্যাকআপ ফাইল।' : 'Invalid JSON backup file structure.');
        setParsedPreview(null);
        setFileContent(null);
      }
    };
    reader.readAsText(file);
  };

  const handleApplyFileRestore = async () => {
    if (!fileContent) return;

    if (
      !window.confirm(
        isBN
          ? 'এই ব্যাকআপ ফাইলটি রিস্টোর করলে লাইভ ফায়ারস্টোর ও লোকাল ডেটাবেজ আপডেট হবে। আপনি কি নিশ্চিত?'
          : 'Restoring this backup file will update the live Firestore database and local store. Proceed?'
      )
    ) {
      return;
    }

    setIsRestoringFile(true);
    try {
      const res = await FirestoreSync.restoreFirestoreFromJSON(fileContent);
      if (res.success) {
        setSnapshots(ERPStore.getBackupSnapshots());
        setSuccessNotice(
          isBN
            ? `ফাইল থেকে সফলভাবে ফায়ারস্টোর ও ডেটাবেজ রিস্টোর হয়েছে (${res.counts?.products || 0} পণ্য, ${res.counts?.sales || res.counts?.saleInvoices || 0} বিক্রয় বিল)।`
            : `Successfully restored Firestore & local database from backup file (${res.counts?.products || 0} products, ${res.counts?.sales || res.counts?.saleInvoices || 0} sales).`
        );
        setSelectedFile(null);
        setFileContent(null);
        setParsedPreview(null);
        setTimeout(() => setSuccessNotice(null), 5000);
      } else {
        setErrorNotice(res.message || 'Failed to restore file');
        setTimeout(() => setErrorNotice(null), 5000);
      }
    } catch (e: any) {
      setErrorNotice(e?.message || 'Restore failed');
      setTimeout(() => setErrorNotice(null), 5000);
    } finally {
      setIsRestoringFile(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Title Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Cloud className="w-6 h-6 text-blue-600" />
            {isBN ? 'ক্লাউড সিঙ্ক ও স্বয়ংক্রিয় ব্যাকআপ সেন্টার' : 'Cloud Sync & Automated Backup Center'}
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            {isBN
              ? 'AES-256 এনক্রিপ্ট করা ক্লাউড স্টোরেজ বাকেট সিঙ্ক, ব্যাকগ্রাউন্ড শিডিউল ও ওয়ান-ক্লিক রিস্টোর'
              : 'End-to-End Encrypted Cloud Bucket Sync (AWS S3, Google Cloud Storage, Cloudflare R2), background schedules & point-in-time restore'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadCurrentDB}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{isBN ? 'ফাইল ডাউনলোড' : 'Download Backup (.json)'}</span>
          </button>
        </div>
      </div>

      {/* ===================== SYSTEM BACKUP CREDENTIALS CARD ===================== */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 border border-slate-800 shadow-sm relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-44 h-44 bg-blue-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">
                  {isBN ? 'সিস্টেম ব্যাকআপ আইডি ও মাস্টার পাসওয়ার্ড' : 'System Backup ID & Master Credentials'}
                </h3>
                {systemCredentials?.backupId ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {isBN ? 'মেটাডেটায় সংরক্ষিত' : 'Stored in ERP Metadata'}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    {isBN ? 'আইডি তৈরি হয়নি' : 'Not Generated'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {isBN
                  ? 'স্বয়ংক্রিয় ক্লাউড সিঙ্ক, লোকাল স্ন্যাপশট ও AES-256 এনক্রিপ্ট করা ডেটাবেজ পুনরুদ্ধারের মাস্টার সিকিউরিটি কী'
                  : 'Zero-Knowledge AES-256 client-side encryption identifier & recovery passphrase'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {systemCredentials?.backupId ? (
              <>
                <button
                  type="button"
                  onClick={() => handleGenerateCredentials(true)}
                  disabled={isGeneratingCreds}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingCreds ? 'animate-spin' : ''}`} />
                  <span>{isBN ? 'নতুন তৈরি / রোটেট' : 'Rotate Credentials'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadKeyfile}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Download offline .txt credential sheet"
                >
                  <Download className="w-3.5 h-3.5 text-blue-400" />
                  <span>{isBN ? 'কী-ফাইল ডাউনলোড' : 'Download Keyfile (.txt)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleStartEditingCreds}
                  className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 hover:text-blue-200 rounded-lg text-xs font-semibold border border-blue-500/30 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isBN ? 'সম্পাদনা' : 'Edit Custom'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleGenerateCredentials(false)}
                disabled={isGeneratingCreds}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{isBN ? 'নতুন ব্যাকআপ আইডি ও পাসওয়ার্ড তৈরি করুন' : 'Generate New Credentials'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Editing Form or Display section */}
        {isEditingCreds ? (
          <form onSubmit={handleSaveCustomCreds} className="mt-4 pt-4 space-y-4 animate-in fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isBN ? 'কাস্টম ব্যাকআপ আইডি' : 'Custom Backup ID / Access Identifier'}
                </label>
                <input
                  type="text"
                  value={customBackupId}
                  onChange={e => setCustomBackupId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                  placeholder="e.g. BISMILLAH-BCK-2026-XXXXXX"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  {isBN ? 'কাস্টম মাস্টার এনক্রিপশন পাসওয়ার্ড' : 'Custom Master Password'}
                </label>
                <input
                  type="text"
                  value={customPassword}
                  onChange={e => setCustomPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white font-mono focus:border-blue-500 focus:outline-none"
                  placeholder="Minimum 8 characters"
                  required
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingCreds(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {isBN ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isBN ? 'সংরক্ষণ করুন' : 'Save Credentials'}</span>
              </button>
            </div>
          </form>
        ) : systemCredentials?.backupId ? (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Backup ID Box */}
              <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-blue-400" />
                    {isBN ? 'ব্যাকআপ আইডি' : 'Backup ID'}
                  </span>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">ID / Access Key</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="font-mono text-xs font-bold text-blue-300 truncate select-all">
                    {systemCredentials.backupId}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(systemCredentials.backupId, 'id')}
                    className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-md text-[11px] flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    title="Copy Backup ID"
                  >
                    {copiedField === 'id' ? (
                      <span className="text-emerald-400 flex items-center gap-1 text-[11px] font-bold">
                        <Check className="w-3.5 h-3.5" /> Copied
                      </span>
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Master Password Box */}
              <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-800 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    {isBN ? 'মাস্টার পাসওয়ার্ড' : 'Master Password'}
                  </span>
                  <span className="text-[10px] text-amber-400/80 font-bold">AES-256 Key</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="font-mono text-xs font-bold text-amber-300 truncate select-all">
                    {showCredsPassword ? systemCredentials.password : '••••••••••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowCredsPassword(!showCredsPassword)}
                      className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-md cursor-pointer transition-colors"
                      title={showCredsPassword ? 'Hide password' : 'Show password'}
                    >
                      {showCredsPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(systemCredentials.password, 'pwd')}
                      className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-md text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                      title="Copy Master Password"
                    >
                      {copiedField === 'pwd' ? (
                        <span className="text-emerald-400 flex items-center gap-1 text-[11px] font-bold">
                          <Check className="w-3.5 h-3.5" /> Copied
                        </span>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Metadata Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
              <div className="flex items-center gap-3">
                <span>
                  <strong className="text-slate-300">{isBN ? 'তৈরির তারিখ:' : 'Generated:'}</strong>{' '}
                  {new Date(systemCredentials.generatedAt).toLocaleString([], {
                    dateStyle: 'medium',
                    timeStyle: 'short'
                  })}
                </span>
                {systemCredentials.fingerprintSha256 && (
                  <span className="hidden sm:inline font-mono text-[10px] text-slate-500">
                    SHA256: {systemCredentials.fingerprintSha256.substring(0, 16)}...
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyFullCredentials}
                  className="text-slate-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer transition-colors text-[11px]"
                >
                  {copiedField === 'full' ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCheck className="w-3.5 h-3.5" /> {isBN ? 'সব কপি হয়েছে' : 'All Copied!'}
                    </span>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{isBN ? 'আইডি ও পাসওয়ার্ড একসাথে কপি' : 'Copy All Credentials'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 p-4 bg-slate-950/60 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <p className="text-xs text-slate-300">
                {isBN
                  ? 'এই ইআরপি ডেটাবেজের জন্য এখনও কোনো ব্যাকআপ আইডি বা পাসওয়ার্ড সংরক্ষিত নেই।'
                  : 'No System Backup ID or Password has been initialized yet in ERP metadata.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleGenerateCredentials(false)}
              disabled={isGeneratingCreds}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{isBN ? 'নতুন ক্রেডেনশিয়াল তৈরি করুন' : 'Generate New Credentials'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Tab Navigation */}
      <div className="flex items-center gap-2 p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80 w-fit">
        <button
          onClick={() => setActiveTab('cloud')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'cloud'
              ? 'bg-white text-blue-700 shadow-xs border border-blue-100'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Cloud className="w-4 h-4 text-blue-600" />
          <span>{isBN ? 'ক্লাউড সিঙ্ক (এনক্রিপ্ট করা বাকেট)' : 'Cloud Sync (Encrypted Bucket)'}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-800 font-bold">
            AES-256
          </span>
        </button>

        <button
          onClick={() => setActiveTab('local')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
            activeTab === 'local'
              ? 'bg-white text-blue-700 shadow-xs border border-blue-100'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <HardDrive className="w-4 h-4 text-slate-700" />
          <span>{isBN ? 'লোকাল স্ন্যাপশট ও শিডিউল' : 'Local Snapshots & Schedule'}</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-200 text-slate-800 font-bold">
            {snapshots.length}
          </span>
        </button>
      </div>

      {/* Notifications */}
      {successNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {errorNotice && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorNotice}</span>
        </div>
      )}

      {/* ===================== TAB 1: CLOUD SYNC ===================== */}
      {activeTab === 'cloud' && (
        <div className="space-y-6">
          {/* Cloud Status Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50/50 border border-blue-200/80 space-y-1">
              <div className="flex items-center justify-between text-blue-700 text-xs font-bold">
                <span>{isBN ? 'ক্লাউড সিঙ্ক স্থিতি' : 'Cloud Sync Engine'}</span>
                <CloudUpload className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    cloudConfig.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span className="text-base font-extrabold text-slate-900 truncate">
                  {cloudConfig.enabled ? `${cloudConfig.provider.toUpperCase()} Bucket` : isBN ? 'বন্ধ' : 'Disabled'}
                </span>
              </div>
              <p className="text-[11px] text-blue-900/70 truncate font-mono">
                {cloudConfig.bucketName || 'No bucket set'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-slate-600 text-xs font-bold">
                <span>{isBN ? 'এনক্রিপশন অ্যালগরিদম' : 'Zero-Knowledge Security'}</span>
                <Lock className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-xs font-extrabold">
                  AES-256-GCM
                </span>
                <span className="text-[11px] font-bold text-slate-600">+ PBKDF2</span>
              </div>
              <p className="text-[11px] text-slate-500">
                {isBN ? 'ক্লাউডে প্রেরণের আগেই ডেটা এনক্রিপ্ট হয়' : 'Client-side encrypted before upload'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/80 space-y-1">
              <div className="flex items-center justify-between text-indigo-800 text-xs font-bold">
                <span>{isBN ? 'সর্বশেষ ক্লাউড সিঙ্ক' : 'Last Cloud Sync'}</span>
                <Clock className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-xs font-extrabold text-indigo-950 pt-1 truncate">
                {cloudConfig.lastSyncTime
                  ? new Date(cloudConfig.lastSyncTime).toLocaleString()
                  : isBN
                  ? 'এখনো সিঙ্ক হয়নি'
                  : 'Never synced'}
              </p>
              <p className="text-[11px] text-indigo-800/70">
                {cloudSnapshots.length} {isBN ? 'টি রিমোট স্ন্যাপশট পাওয়া গেছে' : 'remote snapshots in bucket'}
              </p>
            </div>
          </div>

          {/* Cloud Sync Action Bar: Instant Sync Now & Test Connection */}
          <div className="bg-gradient-to-r from-blue-900 via-slate-900 to-indigo-950 p-5 rounded-2xl text-white shadow-md space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2 text-white">
                  <CloudUpload className="w-5 h-5 text-blue-400" />
                  {isBN ? 'তাত্ক্ষণিক ক্লাউড ব্যাকআপ সিঙ্ক (Upload Encrypted Snapshot)' : 'Instant Encrypted Cloud Upload'}
                </h3>
                <p className="text-xs text-blue-200/80">
                  {isBN
                    ? 'সম্পূর্ণ ডেটাবেজ AES-256 দিয়ে এনক্রিপ্ট করে ক্লাউড স্টোরেজ বাকেটে নিরাপদে আপলোড করুন'
                    : 'Packs live ERP state into a client-side AES-256 encrypted payload and pushes directly to your cloud bucket'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestCloudConnection}
                  disabled={isTestingConnection}
                  className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/20 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isTestingConnection ? 'animate-spin' : ''}`} />
                  <span>{isBN ? 'কানেকশন টেস্ট' : 'Test Connection'}</span>
                </button>
              </div>
            </div>

            {/* Test Connection Banner */}
            {cloudTestResult && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  cloudTestResult.success
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-200 border border-rose-500/30'
                }`}
              >
                {cloudTestResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{cloudTestResult.message}</span>
                {cloudTestResult.latencyMs !== undefined && (
                  <span className="ml-auto font-mono text-[11px] opacity-80">
                    {cloudTestResult.latencyMs}ms
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <input
                type="text"
                placeholder={isBN ? 'স্ন্যাপশট নোট / লেবেল (ঐচ্ছিক)' : 'Snapshot label e.g. Pre-Inventory Audit (Optional)'}
                value={cloudSnapshotLabel}
                onChange={e => setCloudSnapshotLabel(e.target.value)}
                className="p-2.5 bg-white/10 border border-white/20 rounded-xl text-xs font-medium text-white placeholder-blue-200/50 focus:outline-hidden focus:ring-2 focus:ring-blue-400"
              />

              <div className="relative">
                <input
                  type={showEncryptionPassword ? 'text' : 'password'}
                  placeholder={
                    cloudConfig.encryptionPassword
                      ? isBN
                        ? 'পাসওয়ার্ড কনফিগার করা আছে (পরিবর্তন করতে টাইপ করুন)'
                        : 'Using configured password'
                      : isBN
                      ? 'এনক্রিপশন পাসওয়ার্ড দিন'
                      : 'Master Encryption Password'
                  }
                  value={passwordInput}
                  onChange={e => setPasswordInput(e.target.value)}
                  className="w-full p-2.5 bg-white/10 border border-white/20 rounded-xl text-xs font-medium text-white placeholder-blue-200/50 focus:outline-hidden focus:ring-2 focus:ring-blue-400 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowEncryptionPassword(!showEncryptionPassword)}
                  className="absolute right-2.5 top-2.5 text-blue-200/70 hover:text-white"
                >
                  {showEncryptionPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={handleSyncNowToCloud}
                disabled={isSyncingToCloud}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <CloudUpload className={`w-4 h-4 ${isSyncingToCloud ? 'animate-bounce' : ''}`} />
                <span>
                  {isSyncingToCloud
                    ? isBN
                      ? 'এনক্রিপ্ট ও আপলোড হচ্ছে...'
                      : 'Encrypting & Syncing...'
                    : isBN
                    ? 'ক্লাউডে এনক্রিপ্ট করে সেভ করুন'
                    : 'Sync to Cloud Bucket Now'}
                </span>
              </button>
            </div>
          </div>

          {/* Cloud Bucket Configuration Form */}
          <form
            onSubmit={handleSaveCloudConfig}
            className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {isBN ? 'রিমোট ক্লাউড স্টোরেজ বাকেট কনফিগারেশন' : 'Remote Cloud Storage Bucket Configuration'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isBN
                      ? 'Amazon AWS S3, Google Cloud Storage (GCS), Cloudflare R2 বা কাস্টম S3 বাকেটের সাথে যুক্ত করুন'
                      : 'Compatible with AWS S3, Google Cloud Storage, Cloudflare R2, MinIO, or custom S3 storage endpoints'}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                Object Storage
              </span>
            </div>

            <div className="space-y-4 text-xs">
              {/* Toggle Enable Cloud Sync */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <p className="font-bold text-slate-800">
                    {isBN ? 'ক্লাউড সিঙ্ক ফিচার সক্রিয় করুন' : 'Enable Cloud Bucket Synchronization'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isBN
                      ? 'অ্যাপের ব্যাকআপ সরাসরি আপনার দূরবর্তী ক্লাউড বাকেটে সংরক্ষণ হবে'
                      : 'Allows uploading and restoring encrypted backups to/from remote object storage'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cloudConfig.enabled}
                    onChange={e => setCloudConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              {/* Provider & Bucket Name */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'ক্লাউড প্রোভাইডার' : 'Cloud Storage Provider'}
                  </label>
                  <select
                    value={cloudConfig.provider}
                    onChange={e =>
                      setCloudConfig(prev => ({
                        ...prev,
                        provider: e.target.value as any
                      }))
                    }
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800"
                  >
                    <option value="s3">Amazon AWS S3</option>
                    <option value="gcs">Google Cloud Storage (GCS)</option>
                    <option value="r2">Cloudflare R2</option>
                    <option value="custom">Custom S3 / MinIO Endpoint</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'বাকেট নাম (Bucket Name)' : 'Bucket Name'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. bismillah-erp-backups"
                    value={cloudConfig.bucketName}
                    onChange={e => setCloudConfig(prev => ({ ...prev, bucketName: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'রিজিয়ন (Region)' : 'Cloud Region'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ap-southeast-1, us-east-1"
                    value={cloudConfig.region}
                    onChange={e => setCloudConfig(prev => ({ ...prev, region: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium text-slate-800"
                  />
                </div>
              </div>

              {/* Endpoint URL & Storage Prefix */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'কাস্টম এন্ডপয়েন্ট URL (ঐচ্ছিক)' : 'Custom Endpoint URL (Optional)'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. https://storage.googleapis.com or R2 URL"
                    value={cloudConfig.endpointUrl || ''}
                    onChange={e => setCloudConfig(prev => ({ ...prev, endpointUrl: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'স্টোরেজ ফোল্ডার প্রিফিক্স' : 'Storage Path Prefix'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. backups/daily/"
                    value={cloudConfig.storagePrefix}
                    onChange={e => setCloudConfig(prev => ({ ...prev, storagePrefix: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium text-slate-800"
                  />
                </div>
              </div>

              {/* Access Key ID & Secret Access Key */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'অ্যাক্সেস কী আইডি (Access Key ID)' : 'Access Key ID / Client Key'}
                  </label>
                  <input
                    type="text"
                    placeholder="AKIA..."
                    value={cloudConfig.accessKeyId}
                    onChange={e => setCloudConfig(prev => ({ ...prev, accessKeyId: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                    <span>{isBN ? 'সিক্রেট অ্যাক্সেস কী (Secret Access Key)' : 'Secret Access Key / Token'}</span>
                    <button
                      type="button"
                      onClick={() => setShowSecretKey(!showSecretKey)}
                      className="text-blue-600 hover:underline flex items-center gap-1 font-normal text-[11px]"
                    >
                      {showSecretKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {showSecretKey ? 'Hide' : 'Show'}
                    </button>
                  </label>
                  <input
                    type={showSecretKey ? 'text' : 'password'}
                    placeholder="Secret Key"
                    value={cloudConfig.secretAccessKey}
                    onChange={e => setCloudConfig(prev => ({ ...prev, secretAccessKey: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono text-slate-800"
                  />
                </div>
              </div>

              {/* Master Encryption Password (Zero-Knowledge) */}
              <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-xs">
                    <Lock className="w-4 h-4 text-emerald-700" />
                    <span>{isBN ? 'মাস্টার এনক্রিপশন পাসওয়ার্ড (AES-256 Client-Side)' : 'Master Encryption Password (Zero-Knowledge)'}</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 px-2 py-0.5 bg-emerald-100 rounded-full">
                    End-to-End Encrypted
                  </span>
                </div>
                <p className="text-[11px] text-emerald-900/80">
                  {isBN
                    ? 'এই পাসওয়ার্ড দিয়ে ক্লাউডে প্রেরণের পূর্বে ব্রাউজারে স্বয়ংক্রিয়ভাবে ডেটাবেজ এনক্রিপ্ট হবে। বাকেট এডমিন বা তৃতীয় পক্ষ কেউ আপনার আসল ডেটা পড়তে পারবে না।'
                    : 'Database is encrypted in the browser before being transmitted to the cloud bucket. No one (including bucket providers) can read your plaintext data without this password.'}
                </p>

                <div className="relative">
                  <input
                    type={showEncryptionPassword ? 'text' : 'password'}
                    placeholder={isBN ? 'মাস্টার এনক্রিপশন পাসওয়ার্ড লিখুন (কমপক্ষে ৪ অক্ষর)' : 'Enter strong master encryption passphrase (min 4 chars)'}
                    value={cloudConfig.encryptionPassword || ''}
                    onChange={e => setCloudConfig(prev => ({ ...prev, encryptionPassword: e.target.value }))}
                    className="w-full p-2.5 bg-white border border-emerald-300 rounded-xl font-mono text-slate-900 pr-10 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEncryptionPassword(!showEncryptionPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showEncryptionPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Auto Sync on Scheduled Backup Toggle */}
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <p className="font-bold text-slate-800">
                    {isBN ? 'স্বয়ংক্রিয় শিডিউলে ক্লাউড সিঙ্ক' : 'Auto-Sync to Cloud on Every Scheduled Interval'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isBN
                      ? 'লোকাল অটো-ব্যাকআপ হওয়ার সাথে সাথে ক্লাউড বাকেটেও এনক্রিপ্টেড স্ন্যাপশট আপলোড করবে'
                      : 'Automatically encrypts and uploads snapshots to cloud bucket concurrently with background backup schedule'}
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cloudConfig.autoSyncOnSchedule}
                    onChange={e => setCloudConfig(prev => ({ ...prev, autoSyncOnSchedule: e.target.checked }))}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
              </div>

              <div className="pt-2 text-right">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5 ml-auto cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{isBN ? 'ক্লাউড সেটিংস সেভ করুন' : 'Save Cloud Bucket Settings'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* Remote Cloud Snapshots Browser */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-blue-600" />
                  {isBN ? 'রিমোট ক্লাউড বাকেট স্ন্যাপশট তালিকা' : 'Remote Cloud Bucket Snapshots Explorer'}
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {isBN
                    ? 'ক্লাউড স্টোরেজে সংরক্ষিত এনক্রিপ্ট করা স্ন্যাপশট ডিক্রিপ্ট ও রিস্টোর করুন'
                    : `Encrypted archives stored in remote bucket "${cloudConfig.bucketName || 'default'}"`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={loadCloudSnapshots}
                  disabled={isLoadingCloud}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCloud ? 'animate-spin' : ''}`} />
                  <span>{isBN ? 'রিফ্রেশ' : 'Refresh Bucket'}</span>
                </button>
                <span className="text-xs font-bold text-slate-500">
                  {cloudSnapshots.length} {isBN ? 'টি স্ন্যাপশট' : 'Snapshots'}
                </span>
              </div>
            </div>

            {/* Password prompt inline modal if user restores without saved password */}
            {passwordPromptForId && (
              <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                  <span className="flex items-center gap-1.5">
                    <Key className="w-4 h-4 text-amber-700" />
                    {isBN ? 'ডিক্রিপশন পাসওয়ার্ড প্রদান করুন:' : 'Enter Master Password to Decrypt & Restore:'}
                  </span>
                  <button
                    onClick={() => setPasswordPromptForId(null)}
                    className="text-amber-700 hover:text-amber-950 text-xs font-bold"
                  >
                    ✕ Cancel
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Enter Master Encryption Password"
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    className="flex-1 p-2 bg-white border border-amber-300 rounded-lg text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const snap = cloudSnapshots.find(s => s.id === passwordPromptForId);
                      if (snap) handleRestoreCloudSnapshot(passwordPromptForId, snap);
                    }}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                  >
                    {isBN ? 'ডিক্রিপ্ট ও রিস্টোর' : 'Decrypt & Restore'}
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                    <th className="py-2.5 px-3">{isBN ? 'লেবেল ও ক্লাউড পাথ' : 'Label & Key'}</th>
                    <th className="py-2.5 px-3">{isBN ? 'সিঙ্ক সময়' : 'Sync Timestamp'}</th>
                    <th className="py-2.5 px-3 text-center">{isBN ? 'এনক্রিপ্টেড সাইজ' : 'Encrypted Size'}</th>
                    <th className="py-2.5 px-3">{isBN ? 'ডেটা পরিমাপ' : 'Data Counts'}</th>
                    <th className="py-2.5 px-3 text-right">{isBN ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {cloudSnapshots.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                        {isLoadingCloud
                          ? isBN
                            ? 'ক্লাউড বাকেট লোড হচ্ছে...'
                            : 'Checking remote cloud bucket for snapshots...'
                          : isBN
                          ? 'ক্লাউড বাকেটে কোনো স্ন্যাপশট পাওয়া যায়নি। উপরের "Sync to Cloud Bucket Now" বাটনে ক্লিক করে প্রথম স্ন্যাপশট আপলোড করুন।'
                          : 'No remote snapshots found in this bucket. Click "Sync to Cloud Bucket Now" above to upload your first encrypted snapshot.'}
                      </td>
                    </tr>
                  ) : (
                    cloudSnapshots.map(snap => {
                      const isRestoring = isRestoringCloudId === snap.id;
                      return (
                        <tr key={snap.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3">
                            <div className="flex flex-col">
                              <div className="flex items-center gap-2">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                                  {snap.provider.toUpperCase()}
                                </span>
                                <span className="font-bold text-slate-900 truncate max-w-xs">
                                  {snap.label}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono truncate max-w-xs pt-0.5">
                                {snap.key}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-600 text-[11px] whitespace-nowrap">
                            {new Date(snap.timestamp).toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="font-mono text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold">
                              {formatBytes(snap.encryptedSizeBytes)}
                            </span>
                            <div className="text-[10px] text-slate-400 font-mono">
                              orig: {formatBytes(snap.originalSizeBytes)}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-600">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-semibold">
                                {snap.counts.products} Prods
                              </span>
                              <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-semibold">
                                {snap.counts.sales} Sales
                              </span>
                              <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-semibold">
                                {snap.counts.customers} Custs
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleRestoreCloudSnapshot(snap.id, snap)}
                                disabled={isRestoring}
                                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-bold shadow-2xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                title="Decrypt and restore this cloud snapshot"
                              >
                                <CloudDownload className={`w-3 h-3 ${isRestoring ? 'animate-bounce' : ''}`} />
                                <span>{isBN ? 'রিস্টোর' : 'Restore'}</span>
                              </button>

                              <button
                                onClick={async () => {
                                  try {
                                    const all = await ERPStore.getCloudSnapshots();
                                    // Direct file download of encrypted object
                                    const res = await CloudSyncService.downloadAndDecrypt(
                                      cloudConfig,
                                      snap.id,
                                      cloudConfig.encryptionPassword || 'temp'
                                    ).catch(() => null);
                                    // If password wasn't right for full decrypt, download the raw enc file
                                    const rawObjects = CloudSyncService.getRawBucketObjects();
                                    const found = rawObjects.find((o: any) => o.payload?.metadata?.snapshotId === snap.id);
                                    if (found) {
                                      CloudSyncService.downloadEncryptedFile(
                                        found.payload,
                                        `cloud_snapshot_${snap.id}.enc.json`
                                      );
                                    }
                                  } catch (e: any) {
                                    console.error('Download failed:', e);
                                  }
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                title="Download Encrypted JSON (.enc.json)"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteCloudSnapshot(snap.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                title="Delete from Cloud Bucket"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Decrypt & Restore Local Encrypted (.enc.json) File Card */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <FileLock2 className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {isBN ? 'এনক্রিপ্ট করা ফাইল (.enc.json) ডিক্রিপ্ট ও রিস্টোর' : 'Decrypt & Restore Encrypted File (.enc.json)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isBN
                      ? 'পূর্বে ডাউনলোড করা AES-256 এনক্রিপ্ট করা ফাইল আপলোড করে মাস্টার পাসওয়ার্ড দিয়ে রিস্টোর করুন'
                      : 'Upload an encrypted offline archive and decrypt with your master passphrase'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <input
                type="file"
                accept=".json,.enc.json"
                onChange={handleEncryptedFileChange}
                className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />

              {encryptedFilePreview && (
                <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
                    <span className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-indigo-600" />
                      {encryptedFilePreview.metadata?.label || 'Encrypted Archive'}
                    </span>
                    <span className="px-2 py-0.5 bg-indigo-200/80 text-indigo-900 rounded text-[10px] font-mono">
                      {encryptedFilePreview.algorithm}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] text-indigo-950 font-medium">
                    <div>Company: {encryptedFilePreview.metadata?.companyName}</div>
                    <div>Prods: {encryptedFilePreview.metadata?.counts?.products}</div>
                    <div>Sales: {encryptedFilePreview.metadata?.counts?.sales}</div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder={isBN ? 'মাস্টার ডিক্রিপশন পাসওয়ার্ড দিন' : 'Enter Master Decryption Password'}
                      value={encryptedFilePassword}
                      onChange={e => setEncryptedFilePassword(e.target.value)}
                      className="flex-1 p-2 bg-white border border-indigo-300 rounded-lg text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleDecryptAndRestoreEncryptedFile}
                      disabled={isDecryptingLocalFile}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-xs shadow-xs cursor-pointer disabled:opacity-50"
                    >
                      {isDecryptingLocalFile ? 'Decrypting...' : isBN ? 'ডিক্রিপ্ট ও রিস্টোর' : 'Decrypt & Apply'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 2: LOCAL SNAPSHOTS & SCHEDULE ===================== */}
      {activeTab === 'local' && (
        <div className="space-y-6">
          {/* Status Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50/50 border border-blue-200/80 space-y-1">
              <div className="flex items-center justify-between text-blue-700 text-xs font-bold">
                <span>{isBN ? 'স্বয়ংক্রিয় ব্যাকআপ স্থিতি' : 'Auto-Backup Status'}</span>
                <ShieldCheck className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    config.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span className="text-base font-extrabold text-slate-900">
                  {config.enabled
                    ? isBN
                      ? `সক্রিয় (প্রতি ${config.intervalMinutes} মিনিট)`
                      : `Active (Every ${config.intervalMinutes >= 60 ? config.intervalMinutes / 60 + ' hr' : config.intervalMinutes + ' mins'})`
                    : isBN
                    ? 'নিষ্ক্রিয়'
                    : 'Disabled'}
                </span>
              </div>
              <p className="text-[11px] text-blue-900/70">
                {isBN ? 'নির্দিষ্ট সময় পরপর ব্যাকআপ তৈরি হয়' : 'Automated snapshots running in background'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-slate-600 text-xs font-bold">
                <span>{isBN ? 'সর্বশেষ ব্যাকআপ' : 'Last Backup Time'}</span>
                <Clock className="w-4 h-4 text-slate-500" />
              </div>
              <p className="text-sm font-extrabold text-slate-900 pt-1 truncate">
                {config.lastBackupTime
                  ? new Date(config.lastBackupTime).toLocaleString()
                  : 'Never recorded'}
              </p>
              <p className="text-[11px] text-slate-500">
                {snapshots.length} {isBN ? 'টি স্ন্যাপশট সংরক্ষিত' : 'snapshots in local archive'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-1">
              <div className="flex items-center justify-between text-emerald-800 text-xs font-bold">
                <span>{isBN ? 'অটো-ডাউনলোড অপশন' : 'Auto-Download to Device'}</span>
                <Download className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-base font-extrabold text-emerald-950 pt-1">
                {config.autoDownload ? (isBN ? 'অন (সক্রিয়)' : 'Enabled') : isBN ? 'অফ' : 'Disabled'}
              </p>
              <p className="text-[11px] text-emerald-800/70">
                {isBN
                  ? 'নির্ধারিত সময়ে ফাইল স্বয়ংক্রিয় ডাউনলোড'
                  : 'Saves JSON file directly to browser downloads'}
              </p>
            </div>
          </div>

          {/* Main Grid: Auto-Backup Settings & Instant Backup */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Form 1: Auto-Backup Schedule Configuration */}
            <form
              onSubmit={handleSaveConfig}
              className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  {isBN ? 'স্বয়ংক্রিয় ব্যাকআপ শিডিউল সেটিংস' : 'Auto-Backup Schedule Configuration'}
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                  Scheduled Engine
                </span>
              </div>

              <div className="space-y-4 text-xs">
                {/* Toggle Enable */}
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <p className="font-bold text-slate-800">
                      {isBN ? 'স্বয়ংক্রিয় ব্যাকআপ সক্রিয় করুন' : 'Enable Automated Background Backups'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {isBN
                        ? 'অ্যাপ ব্যবহারকালে নির্দিষ্ট সময় অন্তর ব্যাকআপ সংরক্ষণ করবে'
                        : 'Periodically creates timestamped snapshots in background'}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.enabled}
                      onChange={e => setConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Interval Selector */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'ব্যাকআপের পুনরাবৃত্তি সময় (ফ্রিকোয়েন্সি)' : 'Backup Frequency Interval'}
                  </label>
                  <select
                    value={config.intervalMinutes}
                    onChange={e =>
                      setConfig(prev => ({ ...prev, intervalMinutes: Number(e.target.value) }))
                    }
                    disabled={!config.enabled}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800 disabled:opacity-50"
                  >
                    <option value={15}>{isBN ? 'প্রতি ১৫ মিনিট পর পর' : 'Every 15 Minutes'}</option>
                    <option value={30}>{isBN ? 'প্রতি ৩০ মিনিট পর পর' : 'Every 30 Minutes'}</option>
                    <option value={60}>{isBN ? 'প্রতি ১ ঘন্টা পর পর (সুপারিশকৃত)' : 'Every 1 Hour (Recommended)'}</option>
                    <option value={360}>{isBN ? 'প্রতি ৬ ঘন্টা পর পর' : 'Every 6 Hours'}</option>
                    <option value={1440}>{isBN ? 'প্রতিদিন ১ বার (২৪ ঘন্টা)' : 'Daily (Every 24 Hours)'}</option>
                  </select>
                </div>

                {/* Auto download toggle */}
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <p className="font-bold text-slate-800">
                      {isBN ? 'স্বয়ংক্রিয় ফাইল ডাউনলোড' : 'Auto-Download JSON File to PC / Device'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {isBN
                        ? 'প্রতি ব্যাকআপে ব্রাউজার ফোল্ডারে ফাইল সেভ হবে'
                        : 'Automatically triggers a file download to storage drive'}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.autoDownload}
                      onChange={e => setConfig(prev => ({ ...prev, autoDownload: e.target.checked }))}
                      disabled={!config.enabled}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 disabled:opacity-50"></div>
                  </label>
                </div>

                {/* Max snapshots to retain */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isBN ? 'সর্বোচ্চ সংরক্ষিত স্ন্যাপশট সংখ্যা' : 'Maximum Snapshots Retained'}
                  </label>
                  <select
                    value={config.maxSnapshots}
                    onChange={e =>
                      setConfig(prev => ({ ...prev, maxSnapshots: Number(e.target.value) }))
                    }
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-semibold text-slate-800"
                  >
                    <option value={5}>5 Snapshots</option>
                    <option value={10}>10 Snapshots</option>
                    <option value={15}>15 Snapshots</option>
                    <option value={25}>25 Snapshots</option>
                  </select>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const snap = ERPStore.createBackupSnapshot(
                        isBN ? 'টেস্ট স্বয়ংক্রিয় ব্যাকআপ' : 'Test Automated Background Run',
                        true
                      );
                      setSnapshots(ERPStore.getBackupSnapshots());
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors border border-slate-300"
                    title="Simulate scheduled background backup execution"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                    <span>{isBN ? 'ব্যাকগ্রাউন্ড ব্যাকআপ টেস্ট' : 'Test Auto-Backup Run'}</span>
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isBN ? 'শিডিউল সেভ করুন' : 'Save Auto-Backup Settings'}</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Form 2: Manual Instant Snapshot & External Restore */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-emerald-600" />
                  {isBN ? 'ম্যানুয়াল ব্যাকআপ ও ফাইল রিস্টোর' : 'Manual Snapshot & File Restore'}
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  Instant Point-in-Time
                </span>
              </div>

              <div className="space-y-4 text-xs">
                {/* Immediate Live Firestore Backup to JSON */}
                <div className="p-3.5 bg-blue-50/70 rounded-xl border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-blue-900 flex items-center gap-1.5">
                      <Cloud className="w-3.5 h-3.5 text-blue-600" />
                      {isBN ? 'তাৎক্ষণিক লাইভ ফায়ারস্টোর ব্যাকআপ (.json)' : 'Immediate Live Firestore JSON Backup'}
                    </p>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                      Cloud & Local
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-700">
                    {isBN
                      ? 'সমস্ত লাইভ ফায়ারস্টোর কালেকশন থেকে ডেটা ফেচ করে ব্রাউজার স্টোরেজে স্ন্যাপশট হিসেবে সংরক্ষণ করুন এবং .json ফাইল হিসেবে ডাউনলোড করুন।'
                      : 'Fetch all live Firestore collections, save a point-in-time snapshot to browser local storage, and download as a JSON backup file.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleBackupFirestoreJSON}
                    disabled={isBackingUpFirestore}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-2xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer transition-colors text-xs"
                  >
                    <Download className={`w-4 h-4 ${isBackingUpFirestore ? 'animate-bounce' : ''}`} />
                    <span>
                      {isBackingUpFirestore
                        ? (isBN ? 'ব্যাকআপ হচ্ছে...' : 'Backing up Firestore...')
                        : (isBN ? 'ফায়ারস্টোর ব্যাকআপ ডাউনলোড করুন' : 'Backup Live Firestore to JSON')}
                    </span>
                  </button>
                </div>

                {/* Create manual snapshot */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <p className="font-bold text-slate-800">
                    {isBN ? 'তাত্ক্ষণিক ব্যাকআপ স্ন্যাপশট নিন' : 'Create Instant Manual Snapshot'}
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={isBN ? 'স্ন্যাপশট নোট / লেবেল (ঐচ্ছিক)' : 'Snapshot label e.g. Pre-month-close (Optional)'}
                      value={customLabel}
                      onChange={e => setCustomLabel(e.target.value)}
                      className="flex-1 p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium"
                    />
                    <button
                      type="button"
                      onClick={handleCreateManualSnapshot}
                      disabled={isCreatingSnapshot}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Save className={`w-3.5 h-3.5 ${isCreatingSnapshot ? 'animate-spin' : ''}`} />
                      <span>{isBN ? 'স্ন্যাপশট নিন' : 'Snapshot Now'}</span>
                    </button>
                  </div>
                </div>

                {/* Restore from JSON file upload */}
                <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    {isBN ? 'কম্পিউটার থেকে ব্যাকআপ ফাইল (.json) আপলোড করে রিস্টোর' : 'Restore from JSON Backup File'}
                  </p>

                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                  />

                  {parsedPreview && (
                    <div className="mt-2 p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold text-blue-900">
                        <span>{isBN ? 'ফাইল বিশ্লেষণ সম্পন্ন:' : 'Valid Backup File Preview:'}</span>
                        <span className="text-emerald-700 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Ready
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 text-[10px] text-slate-700 font-medium pt-1">
                        <div>{parsedPreview.products} Products</div>
                        <div>{parsedPreview.sales} Sales</div>
                        <div>{parsedPreview.customers} Customers</div>
                        <div>{parsedPreview.purchases} Purchases</div>
                        <div>{parsedPreview.accounts} Accounts</div>
                      </div>

                      <button
                        type="button"
                        onClick={handleApplyFileRestore}
                        disabled={isRestoringFile}
                        className="mt-2 w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-bold text-xs shadow-xs cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isRestoringFile && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                        <span>
                          {isRestoringFile
                            ? (isBN ? 'রিস্টোর হচ্ছে...' : 'Restoring Collections...')
                            : (isBN ? 'এই ফাইল দিয়ে ডেটাবেজ ও ফায়ারস্টোর রিস্টোর করুন' : 'Apply & Restore Firestore & Database from File')}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Local Snapshot History Table */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <FileJson className="w-4 h-4 text-blue-600" />
                  {isBN ? 'সংরক্ষিত ব্যাকআপ স্ন্যাপশট তালিকা' : 'Saved Local Backup Snapshots'}
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {isBN
                    ? 'যেকোনো পূর্ববর্তী সময়ে ওয়ান-ক্লিক রিস্টোর বা ফাইল ডাউনলোড করুন'
                    : 'Instantly roll back to a specific timestamp or download individual snapshot archives'}
                </p>
              </div>

              <span className="text-xs font-bold text-slate-500">
                {snapshots.length} {isBN ? 'টি রেকর্ড' : 'Snapshots'}
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                    <th className="py-2.5 px-3">{isBN ? 'লেবেল ও ধরণ' : 'Label & Type'}</th>
                    <th className="py-2.5 px-3">{isBN ? 'তারিখ ও সময়' : 'Timestamp'}</th>
                    <th className="py-2.5 px-3 text-center">{isBN ? 'আকার' : 'Size'}</th>
                    <th className="py-2.5 px-3">{isBN ? 'ডেটা পরিমাপ' : 'Data Counts'}</th>
                    <th className="py-2.5 px-3 text-right">{isBN ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {snapshots.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                        {isBN ? 'কোনো ব্যাকআপ স্ন্যাপশট পাওয়া যায়নি।' : 'No backup snapshots available yet.'}
                      </td>
                    </tr>
                  ) : (
                    snapshots.map(snap => {
                      const isRestoring = isRestoringId === snap.id;
                      return (
                        <tr key={snap.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  snap.isAuto
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {snap.isAuto ? 'AUTO' : 'MANUAL'}
                              </span>
                              <span className="font-semibold text-slate-900 truncate max-w-xs">
                                {snap.label}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-600 text-[11px] whitespace-nowrap">
                            {new Date(snap.timestamp).toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-500">
                            {formatBytes(snap.sizeBytes)}
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-600">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-semibold">
                                {snap.counts.products} Prods
                              </span>
                              <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-semibold">
                                {snap.counts.sales} Sales
                              </span>
                              <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-700 font-semibold">
                                {snap.counts.customers} Custs
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleRestoreSnapshot(snap.id, snap.label)}
                                disabled={isRestoring}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-[11px] font-bold shadow-2xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                title="Restore database to this point"
                              >
                                <RotateCcw className={`w-3 h-3 ${isRestoring ? 'animate-spin' : ''}`} />
                                <span>{isBN ? 'রিস্টোর' : 'Restore'}</span>
                              </button>

                              <button
                                onClick={() => {
                                  const blob = new Blob([snap.dataJson], { type: 'application/json' });
                                  const url = URL.createObjectURL(blob);
                                  const a = document.createElement('a');
                                  a.href = url;
                                  a.download = `snapshot_${snap.id}.json`;
                                  a.click();
                                  URL.revokeObjectURL(url);
                                }}
                                className="p-1 text-slate-500 hover:text-blue-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                title="Download JSON"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>

                              <button
                                onClick={() => handleDeleteSnapshot(snap.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                title="Delete Snapshot"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================== FACTORY RESET / SAMPLE SEED RESET CARD ===================== */}
      <div className="bg-white rounded-2xl p-5 border border-rose-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100 text-rose-600">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {isBN ? 'ফ্যাক্টরি রিসেট ও নমুনা ডেটাবেস (Factory Reset & Sample Seed)' : 'Factory Reset & Sample Database Seed'}
              </h3>
              <p className="text-xs text-slate-500">
                {isBN
                  ? 'টেস্টিং ডেটা মুছে ফেলে প্রাথমিক ইলেকট্রনিক্স ও অ্যাপ্লায়েন্সেস ডেমো ডেটায় ফিরে যান।'
                  : 'Restore factory starter products, demo customer accounts, clean invoices, and default ledger.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowResetDbModal(true)}
            className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shrink-0"
          >
            <RotateCcw className="w-4 h-4 text-rose-600" />
            <span>{isBN ? 'নমুনা ডেটাবেস রিসেট করুন' : 'Reset Sample Database'}</span>
          </button>
        </div>
      </div>

      {/* ===================== HARD RESET / WIPE FIRESTORE & LOCAL ===================== */}
      <div className="bg-white rounded-2xl p-5 border border-red-300 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-100 border border-red-200 text-red-700">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-red-900">
                {isBN ? 'হার্ড রিসেট ও সমস্ত ডেটা মুছে ফেলা (Hard Reset & Wipe All Collections)' : 'Hard Reset & Wipe All Firestore Collections'}
              </h3>
              <p className="text-xs text-red-600 font-medium">
                {isBN
                  ? 'স্থায়ীভাবে সমস্ত ফায়ারস্টোর কালেকশন এবং লোকাল ডেটা মুছে ফেলে শূন্য থেকে ব্যবসা শুরু করুন।'
                  : 'Permanently wipe all Firestore collections, products, invoices, customers, and local records for a completely fresh business start.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setHardResetConfirmText('');
              setShowHardResetModal(true);
            }}
            className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-xs shrink-0"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isBN ? 'হার্ড রিসেট (সব মুছে ফেলুন)' : 'Execute Hard Reset'}</span>
          </button>
        </div>
      </div>

      {/* Hard Reset Confirmation Modal */}
      {showHardResetModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-red-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-red-100 text-red-700 rounded-2xl">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-red-900">
                  {isBN ? 'হার্ড রিসেট নিশ্চিতকরণ' : 'Hard Reset Confirmation'}
                </h3>
                <p className="text-xs text-red-600 font-medium">
                  {isBN ? 'এই কাজটি অপরিবর্তনীয়।' : 'This action is irreversible and destructive.'}
                </p>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-800 space-y-2">
              <p className="font-bold">
                {isBN
                  ? 'সতর্কতা: এটি আপনার ফায়ারস্টোর ক্লাউড ডেটাবেসের সমস্ত কালেকশন (প্রোডাক্ট, কাস্টমার, ইনভয়েস, অ্যাকাউন্টস, কিস্তি ইত্যাদি) এবং লোকাল স্টোরেজ স্থায়ীভাবে মুছে ফেলবে।'
                  : 'Warning: This will permanently wipe all collections in your Firestore database (products, invoices, customers, accounts, installments, etc.) and local storage.'}
              </p>
              <p className="text-[11px] text-red-700">
                {isBN
                  ? 'ব্যবসা আজ নতুন করে শুরু করার জন্য এটি ব্যবহার করা হয়।'
                  : 'Use this only when you want a completely empty slate to start your business from day one.'}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">
                {isBN
                  ? 'নিশ্চিত করতে বক্সে "HARD RESET" লিখুন:'
                  : 'Type "HARD RESET" below to confirm:'}
              </label>
              <input
                type="text"
                value={hardResetConfirmText}
                onChange={e => setHardResetConfirmText(e.target.value)}
                placeholder="HARD RESET"
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowHardResetModal(false)}
                disabled={isHardResetting}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                {isBN ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleHardReset}
                disabled={hardResetConfirmText !== 'HARD RESET' || isHardResetting}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isHardResetting && <RefreshCw className="w-4 h-4 animate-spin" />}
                <span>{isBN ? 'সব মুছে ফেলুন (Wipe All)' : 'Wipe All & Reset'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Sample Database Modal */}
      <ResetDatabaseModal
        isOpen={showResetDbModal}
        onClose={() => setShowResetDbModal(false)}
        onSuccess={() => {
          setSnapshots(ERPStore.getBackupSnapshots());
          setCloudConfig(ERPStore.getCloudSyncConfig());
          setSuccessNotice(isBN ? 'নমুনা ডেটাবেস সফলভাবে রিস্টোর হয়েছে।' : 'Sample database successfully restored.');
          setTimeout(() => setSuccessNotice(null), 4000);
        }}
      />
    </div>
  );
};
