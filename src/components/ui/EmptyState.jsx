export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center"
      style={{
        borderColor: 'var(--mv-border)',
        backgroundColor: 'var(--mv-surface)',
      }}
    >
      {Icon && (
        <div
          className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: 'var(--mv-primary-light)',
            color: 'var(--mv-primary)',
          }}
        >
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm" style={{ color: 'var(--mv-text-muted)' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-xl bg-[#16834A] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#145C35]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
