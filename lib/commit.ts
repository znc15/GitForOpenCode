type Stringable = { toString(): string };

type ShellExec = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<{ stdout: Stringable; stderr: Stringable; exitCode: number }>;

export interface CommitResult {
  success: boolean;
  message: string;
  commitHash?: string;
}

export async function executeCommit(
  $: ShellExec,
  worktree: string,
  commitMessage: string,
): Promise<CommitResult> {
  if (!commitMessage.trim()) {
    return { success: false, message: "提交信息不能为空。" };
  }

  try {
    const result = await $`git -C ${worktree} commit -m ${commitMessage}`;
    const output = result.stdout.toString().trim();

    const hashMatch = output.match(/\[[\w/.-]+ ([a-f0-9]+)\]/);
    const commitHash = hashMatch?.[1];

    return {
      success: true,
      message: output,
      commitHash,
    };
  } catch (err: unknown) {
    const error = err as { stdout?: Stringable; stderr?: Stringable };
    const output = [
      error.stderr?.toString() || "",
      error.stdout?.toString() || "",
    ]
      .filter(Boolean)
      .join("\n")
      .trim();

    return {
      success: false,
      message: `git commit 失败:\n${output || "未知错误"}`,
    };
  }
}
