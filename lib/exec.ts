import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

type Stringable = { toString(): string };

export type ShellResult = {
  stdout: Stringable;
  stderr: Stringable;
  exitCode: number;
};

export type ShellExec = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<ShellResult>;

/**
 * 把任意值转成字符串，并用 POSIX 单引号转义，安全嵌入 shell 命令。
 * 单引号内部的 ' 用 '\'' 序列退出再插入再恢复。
 */
function shellQuote(value: unknown): string {
  const str = Array.isArray(value)
    ? value.map((v) => String(v)).join(" ")
    : String(value);
  return `'${str.replace(/'/g, "'\\''")}'`;
}

/**
 * 把模板字符串和插入值拼接成完整 shell 命令。
 * 字面量部分原样拼接（保留 `>`、`|`、`&&` 等 shell 操作符），
 * 插入值通过 shellQuote 转义，防止注入。
 */
function buildCommand(
  strings: TemplateStringsArray,
  values: unknown[],
): string {
  let command = strings[0];
  for (let i = 0; i < values.length; i++) {
    command += shellQuote(values[i]);
    command += strings[i + 1] ?? "";
  }
  return command;
}

/**
 * Node 实现的 ShellExec，与 Bun Shell 接口兼容。
 * 失败时抛出带 stdout/stderr/exitCode 的 error，与上游使用方式保持一致。
 */
export function createNodeShell(): ShellExec {
  return async (strings, ...values) => {
    const command = buildCommand(strings, values);
    try {
      const { stdout, stderr } = await execAsync(command, {
        // 大部分 git 输出在 1MB 以内，预留 16MB 应对 diff
        maxBuffer: 16 * 1024 * 1024,
      });
      return {
        stdout,
        stderr,
        exitCode: 0,
      };
    } catch (err) {
      const e = err as NodeJS.ErrnoException & {
        stdout?: string;
        stderr?: string;
        code?: number | string;
      };
      const wrapped = new Error(e.message) as Error & ShellResult;
      wrapped.stdout = e.stdout ?? "";
      wrapped.stderr = e.stderr ?? e.message ?? "";
      wrapped.exitCode = typeof e.code === "number" ? e.code : 1;
      throw wrapped;
    }
  };
}

/**
 * 解析候选的 ctx.$，仅当它确实可调用时返回，否则返回 Node fallback。
 * 这是修复 ctx.$ 在某些 OpenCode 运行时下为 undefined 的根因。
 */
export function resolveShell(candidate: unknown): ShellExec {
  if (typeof candidate === "function") {
    return candidate as ShellExec;
  }
  return createNodeShell();
}
