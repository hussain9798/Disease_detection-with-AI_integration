import { Link } from "react-router-dom";
import "./AppBrand.css";

interface AppBrandProps {
  to?: string;
  className?: string;
}

export default function AppBrand({ to = "/", className = "" }: AppBrandProps) {
  const content = (
    <>
      <img src="/logo.png" alt="" className="app-brand-logo" width={40} height={40} />
      <span className="app-brand-name">MediScan AI</span>
    </>
  );

  const cls = ["app-brand", className].filter(Boolean).join(" ");

  if (to) {
    return (
      <Link to={to} className={cls}>
        {content}
      </Link>
    );
  }

  return <div className={cls}>{content}</div>;
}
