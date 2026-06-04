import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { useToast } from "../components/ui/toast";
import { useAuthStore } from "../stores/auth-store";

const schema = z.object({ email: z.string().email(), password: z.string().min(6) });
type FormValue = z.infer<typeof schema>;

export const LoginPage = () => {
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();
  const toast = useToast();
  const { register, handleSubmit, formState } = useForm<FormValue>({
    resolver: zodResolver(schema),
    defaultValues: { email: "admin@pos.test", password: "password123" }
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await login(values.email, values.password);
      navigate("/");
    } catch {
      toast.show({ title: "Login gagal", description: "Cek email dan password.", type: "error" });
    }
  });

  return (
    <main className="grid min-h-screen place-items-center bg-background p-4">
      <Card className="w-full max-w-md p-6">
        <div className="mb-6 flex items-center gap-3">
          <img src="/logo.png" alt="POS Logo" className="h-20 w-20 object-contain" />
          <div>
            <h1 className="text-xl font-bold">Alika POS</h1>
            <p className="text-sm text-muted-foreground">Masuk ke terminal operasional</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <Input placeholder="Email" {...register("email")} />
          <Input placeholder="Password" type="password" {...register("password")} />
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Memproses..." : "Login"}</Button>
        </form>
        <div className="mt-5 rounded-md bg-muted p-3 text-xs text-muted-foreground">
          Admin: admin@pos.test / password123
        </div>
      </Card>
    </main>
  );
};
