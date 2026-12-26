import { Link } from 'react-router';

const FullLogo = () => {
  return (
    <Link to="/live-board" className="flex items-center gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-primary text-primary-foreground">
        {/* Ikon Tudung Saji (Cloche) KDS */}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="5.5" r="1.5" />
          <path d="M4.5 14.5C4.5 10.3579 7.85786 7 12 7C16.1421 7 19.5 10.3579 19.5 14.5H4.5Z" />
          <rect x="3" y="16.5" width="18" height="2" rx="1" />
        </svg>
      </div>
      <div className="flex flex-col leading-none group-data-[state=collapsed]:hidden">
        <span className="text-sm font-bold tracking-tight text-foreground">
          Dapur Sync
        </span>
        <span className="mt-0.5 text-[10px] font-medium tracking-wider text-muted-foreground">
          KDS &amp; POS
        </span>
      </div>
    </Link>
  );
};

export default FullLogo;
