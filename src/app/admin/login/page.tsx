import { WhatsAppButton } from "@/components/WhatsAppButton";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "suraj@2026") {
      setSuccess(true);
    } else {
      setError("Invalid password");
    }
  };

  if (success) {
    return <div className="min-h-screen">Redirecting to admin...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-900/80 flex items-center justify-center p-6">
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 max-w-md w-full">
        <h2 className="text-2xl font-bold text-center mb-6 text-white">Admin Login</h2>

        {error && (
          <div className="bg-red-600/20 border-l-4 border-red-600 text-red-400 p-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-white">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-gray-800/50 border border-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors"
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 px-8 rounded-full bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
          >
            Login
          </button>
        </form>

        <WhatsAppButton
          message="Contact support"
          className="mt-4 bg-green-600/90 hover:bg-green-700 w-full"
        >
          Need Help?
        </WhatsAppButton>
      </div>
    </div>
  );
}