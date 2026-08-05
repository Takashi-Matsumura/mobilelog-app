export function EmployeeHeader({ employeeName }: { employeeName: string }) {
  return (
    <header className="flex items-center justify-between border-b border-black/10 px-safe pt-safe py-3">
      <div>
        <p className="text-xs text-foreground/60">ログイン中</p>
        <p className="text-sm font-semibold text-foreground">{employeeName} さん</p>
      </div>
      <form action="/logout" method="post">
        <button type="submit" className="text-sm text-danger underline">
          ログアウト
        </button>
      </form>
    </header>
  );
}
