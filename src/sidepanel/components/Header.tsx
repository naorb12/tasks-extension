interface Props {
  onLogout: () => void;
  email: string | null;
}

export default function Header({ onLogout, email }: Props) {
  return (
    <div className="header">
      <div>
        <span className="header-title">Tasks</span>
        {email && <span className="header-email">{email}</span>}
      </div>
      <button className="icon-btn" onClick={onLogout} title="Sign out">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
        </svg>
      </button>
    </div>
  )
}
