export function FieldError({ name, message }: { name: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={`${name}-error`} role="alert" className="text-sm font-medium text-destructive">
      {message}
    </p>
  );
}
