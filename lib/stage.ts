type Stringable = { toString(): string };

type ShellExec = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<{ stdout: Stringable; stderr: Stringable; exitCode: number }>;

export interface StageResult {
  success: boolean;
  stagedFiles: string[];
  message: string;
}

export async function stageFiles(
  $: ShellExec,
  worktree: string,
  files: string[],
): Promise<StageResult> {
  if (files.length === 0) {
    return { success: false, stagedFiles: [], message: "没有指定要暂存的文件。" };
  }

  const succeeded: string[] = [];
  const failed: string[] = [];

  for (const file of files) {
    try {
      await $`git -C ${worktree} add -- ${file}`;
      succeeded.push(file);
    } catch {
      failed.push(file);
    }
  }

  if (failed.length > 0) {
    return {
      success: succeeded.length > 0,
      stagedFiles: succeeded,
      message:
        `暂存了 ${succeeded.length} 个文件。` +
        `\n以下 ${failed.length} 个文件暂存失败: ${failed.map((f) => `\`${f}\``).join(", ")}`,
    };
  }

  return {
    success: true,
    stagedFiles: succeeded,
    message: `成功暂存 ${succeeded.length} 个文件。`,
  };
}

export async function stageAll(
  $: ShellExec,
  worktree: string,
): Promise<StageResult> {
  try {
    await $`git -C ${worktree} add -A`;

    const result = await $`git -C ${worktree} diff --cached --name-only`;
    const stagedFiles = result.stdout.toString().trim().split("\n").filter(Boolean);

    return {
      success: true,
      stagedFiles,
      message: `成功暂存所有变更 (${stagedFiles.length} 个文件)。`,
    };
  } catch (err: unknown) {
    const error = err as { stderr?: Stringable };
    return {
      success: false,
      stagedFiles: [],
      message: `git add -A 失败: ${error.stderr?.toString() || "未知错误"}`,
    };
  }
}
