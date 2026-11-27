// A CSS-only entrance, so server-rendered content is visible even before hydration.
export default function PageWrapper({ children }) {
  return <div className="page-transition">{children}</div>;
}
