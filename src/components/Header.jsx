export default function Header({ onLogoClick }) {
  return (
    <header className="header">
      <button className="logo" onClick={onLogoClick}>CURBSIDE</button>
      <button className="link-button">Sign in</button>
    </header>
  )
}