import { ArrowRight } from "lucide-react";
import Plane from "@/shared/ui/Plane";

type Props = { busy: boolean; error: string; onLogin: (code: string) => void };
export default function LoginForm({ busy, error, onLogin }: Props) {
  return (
    <form
      method="post"
      className="login"
      onSubmit={(e) => {
        e.preventDefault();
        onLogin(String(new FormData(e.currentTarget).get("code")));
      }}
    >
      <Plane />
      <h1>Вход в Протокол</h1>
      <label htmlFor="code">Код доступа команды</label>
      <input
        type="password"
        id="code"
        name="code"
        required
        autoComplete="current-password"
      />
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="primary">
        Войти <ArrowRight />
      </button>
    </form>
  );
}
