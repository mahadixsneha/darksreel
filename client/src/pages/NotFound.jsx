import { Link } from 'react-router-dom';
import { HiHome } from 'react-icons/hi';
export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#080808] px-4">
      <div className="text-center">
        <h1 className="text-8xl font-black text-brand mb-3">404</h1>
        <p className="text-white/50 text-lg font-medium mb-2">Page not found</p>
        <p className="text-white/25 text-sm mb-8">The page you're looking for doesn't exist.</p>
        <Link to="/" className="btn-primary inline-flex items-center gap-2">
          <HiHome className="w-4 h-4" /> Go Home
        </Link>
      </div>
    </div>
  );
}
