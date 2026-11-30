import { useNavigate } from 'react-router-dom';
import {
  FolderPlus,
  Images,
  Layers,
  PhoneCall,
  ShieldPlus,
  StickyNote,
} from 'lucide-react';
import Modal from '../ui/Modal';
import { useVault } from '../../context/VaultContext';

const QUICK_OPTIONS = [
  {
    title: 'Add Contact',
    description: 'Save a contact into Family, Friends, Professional, or a custom folder',
    icon: PhoneCall,
    route: '/emergency-contacts?action=new',
  },
  {
    title: 'Add Contact Group',
    description: 'Create a new custom group to organize your contacts',
    icon: FolderPlus,
    route: '/contacts?action=new-group',
  },
  {
    title: 'Bulk Add Contacts',
    description: 'Paste 15, 40, or 100+ contacts at once in notepad mode',
    icon: Layers,
    route: '/contacts?action=bulk',
  },
  {
    title: 'Upload Photos / Videos',
    description: 'Store personal photos and videos in your media vault',
    icon: Images,
    route: '/media?action=upload',
  },
  {
    title: 'Create Personal Note',
    description: 'Write a rich note, checklist, or travel plan',
    icon: StickyNote,
    route: '/notes?action=new',
  },
  {
    title: 'Create Protected Record',
    description: 'Add a password-protected note, contact, or record',
    icon: ShieldPlus,
    route: '/protected?action=new',
  },
];

export default function QuickAddModal() {
  const { quickAddState, closeQuickAdd } = useVault();
  const navigate = useNavigate();

  const handleSelect = (route) => {
    closeQuickAdd();
    navigate(route);
  };

  return (
    <Modal
      open={quickAddState.open}
      onClose={closeQuickAdd}
      title="Quick Add to MyVault"
      subtitle="Choose what you would like to create"
      maxWidth="max-w-2xl"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {QUICK_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.title}
              type="button"
              onClick={() => handleSelect(opt.route)}
              className="group flex items-start gap-3.5 rounded-2xl border p-4 text-left transition hover:border-[#16834A] hover:shadow-md"
              style={{
                borderColor: 'var(--mv-border)',
                backgroundColor: 'var(--mv-surface-alt)',
              }}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16834A] text-white transition group-hover:bg-[#145C35]">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold">{opt.title}</div>
                <div className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--mv-text-muted)' }}>
                  {opt.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
