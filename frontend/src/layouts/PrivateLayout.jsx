import Navbar from "../component/Navbar";

export default function PrivateLayout({ children }) {
  return (
    <>
      <Navbar />
      <div style={{ marginTop: "20px" }}>
        {children}
      </div>
    </>
  );
}
