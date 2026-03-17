type Stringable = { toString(): string };

type ShellExec = (
  strings: TemplateStringsArray,
  ...values: unknown[]
) => Promise<{ stdout: Stringable; stderr: Stringable; exitCode: number }>;

export interface IgnoreScanReport {
  currentIgnore: string | null;
  trackedDirs: string[];
  trackedFiles: string[];
  configFiles: string[];
  suggestions: IgnoreSuggestion[];
}

export interface IgnoreSuggestion {
  pattern: string;
  reason: string;
  category: IgnoreCategory;
  detected: string[];
}

export type IgnoreCategory =
  | "dependencies"
  | "build"
  | "editor"
  | "os"
  | "runtime"
  | "ai"
  | "test"
  | "misc";

interface IgnoreRule {
  patterns: string[];
  markers: string[];
  dirMarkers: string[];
  reason: string;
  category: IgnoreCategory;
  ignoreEntries: string[];
}

const IGNORE_RULES: IgnoreRule[] = [
  {
    patterns: [],
    markers: ["package.json"],
    dirMarkers: ["node_modules"],
    reason: "Node.js 依赖目录，应通过 npm install 恢复",
    category: "dependencies",
    ignoreEntries: ["node_modules/"],
  },
  {
    patterns: [],
    markers: ["Cargo.toml"],
    dirMarkers: ["target"],
    reason: "Rust 构建产物目录",
    category: "build",
    ignoreEntries: ["target/"],
  },
  {
    patterns: [],
    markers: ["go.mod"],
    dirMarkers: [],
    reason: "Go 模块缓存",
    category: "dependencies",
    ignoreEntries: ["vendor/"],
  },
  {
    patterns: [],
    markers: ["requirements.txt", "setup.py", "pyproject.toml", "Pipfile"],
    dirMarkers: ["__pycache__", ".venv", "venv"],
    reason: "Python 缓存和虚拟环境",
    category: "runtime",
    ignoreEntries: ["__pycache__/", "*.pyc", "*.pyo", ".venv/", "venv/", ".eggs/", "*.egg-info/"],
  },
  {
    patterns: [],
    markers: ["composer.json"],
    dirMarkers: ["vendor"],
    reason: "PHP Composer 依赖目录",
    category: "dependencies",
    ignoreEntries: ["vendor/"],
  },
  {
    patterns: [],
    markers: ["Gemfile"],
    dirMarkers: [],
    reason: "Ruby 依赖",
    category: "dependencies",
    ignoreEntries: [".bundle/", "vendor/bundle/"],
  },
  {
    patterns: [],
    markers: ["build.gradle", "pom.xml"],
    dirMarkers: ["build", ".gradle"],
    reason: "Java/Kotlin 构建产物",
    category: "build",
    ignoreEntries: ["build/", ".gradle/", "*.class", "*.jar"],
  },
  {
    patterns: [],
    markers: ["Package.swift", "*.xcodeproj"],
    dirMarkers: [".build"],
    reason: "Swift 构建产物",
    category: "build",
    ignoreEntries: [".build/", "*.xcuserdata/", "DerivedData/"],
  },
  {
    patterns: [],
    markers: ["tsconfig.json"],
    dirMarkers: ["dist"],
    reason: "TypeScript 编译产物",
    category: "build",
    ignoreEntries: ["dist/", "*.tsbuildinfo"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: ["dist", "build", "out", "_build"],
    reason: "通用构建输出目录",
    category: "build",
    ignoreEntries: ["dist/", "build/", "out/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".idea"],
    reason: "JetBrains IDE 配置",
    category: "editor",
    ignoreEntries: [".idea/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".vscode"],
    reason: "VS Code 配置",
    category: "editor",
    ignoreEntries: [".vscode/"],
  },
  {
    patterns: ["*.sublime-*"],
    markers: [],
    dirMarkers: [],
    reason: "Sublime Text 配置",
    category: "editor",
    ignoreEntries: ["*.sublime-project", "*.sublime-workspace"],
  },
  {
    patterns: [".DS_Store"],
    markers: [],
    dirMarkers: [],
    reason: "macOS 系统文件",
    category: "os",
    ignoreEntries: [".DS_Store"],
  },
  {
    patterns: ["Thumbs.db", "desktop.ini"],
    markers: [],
    dirMarkers: [],
    reason: "Windows 系统文件",
    category: "os",
    ignoreEntries: ["Thumbs.db", "desktop.ini"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".sisyphus"],
    reason: "Sisyphus AI 代理工作区",
    category: "ai",
    ignoreEntries: [".sisyphus/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".cursor"],
    reason: "Cursor AI 编辑器配置",
    category: "ai",
    ignoreEntries: [".cursor/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".aider*"],
    reason: "Aider AI 编码助手产物",
    category: "ai",
    ignoreEntries: [".aider*"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".copilot"],
    reason: "GitHub Copilot 缓存",
    category: "ai",
    ignoreEntries: [".copilot/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".claude"],
    reason: "Claude Code 工作目录",
    category: "ai",
    ignoreEntries: [".claude/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: ["coverage", ".nyc_output"],
    reason: "测试覆盖率报告",
    category: "test",
    ignoreEntries: ["coverage/", ".nyc_output/"],
  },
  {
    patterns: [".env", ".env.local", ".env.*.local"],
    markers: [],
    dirMarkers: [],
    reason: "环境变量文件（可能包含敏感信息）",
    category: "misc",
    ignoreEntries: [".env", ".env.local", ".env.*.local"],
  },
  {
    patterns: ["*.log", "npm-debug.log*", "yarn-debug.log*", "yarn-error.log*"],
    markers: [],
    dirMarkers: [],
    reason: "日志文件",
    category: "misc",
    ignoreEntries: ["*.log", "npm-debug.log*", "yarn-debug.log*", "yarn-error.log*"],
  },
  {
    patterns: ["*.swp", "*.swo", "*~"],
    markers: [],
    dirMarkers: [],
    reason: "编辑器临时文件（Vim 等）",
    category: "editor",
    ignoreEntries: ["*.swp", "*.swo", "*~"],
  },
  {
    patterns: ["*.tgz", "*.tar.gz", "*.zip"],
    markers: [],
    dirMarkers: [],
    reason: "压缩包 / npm 发布产物",
    category: "misc",
    ignoreEntries: ["*.tgz"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".terraform"],
    reason: "Terraform 状态和插件缓存",
    category: "runtime",
    ignoreEntries: [".terraform/", "*.tfstate", "*.tfstate.backup"],
  },
  {
    patterns: [],
    markers: ["docker-compose.yml", "Dockerfile"],
    dirMarkers: [],
    reason: "Docker 运行时产物",
    category: "runtime",
    ignoreEntries: [".docker/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".next"],
    reason: "Next.js 构建缓存",
    category: "build",
    ignoreEntries: [".next/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".nuxt"],
    reason: "Nuxt.js 构建缓存",
    category: "build",
    ignoreEntries: [".nuxt/"],
  },
  {
    patterns: [],
    markers: [],
    dirMarkers: [".turbo"],
    reason: "Turborepo 缓存",
    category: "build",
    ignoreEntries: [".turbo/"],
  },
];

export async function scanForIgnore(
  $: ShellExec,
  worktree: string,
): Promise<IgnoreScanReport> {
  let currentIgnore: string | null = null;
  try {
    const result = await $`cat ${worktree}/.gitignore`;
    currentIgnore = result.stdout.toString();
  } catch {
    // .gitignore 不存在
  }

  const existingPatterns = new Set<string>();
  if (currentIgnore) {
    for (const line of currentIgnore.split("\n")) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#")) {
        existingPatterns.add(trimmed);
      }
    }
  }

  let trackedDirs: string[] = [];
  let trackedFiles: string[] = [];
  let configFiles: string[] = [];

  try {
    const dirResult = await $`ls -1 ${worktree}`;
    const allEntries = dirResult.stdout.toString().trim().split("\n").filter(Boolean);

    for (const entry of allEntries) {
      try {
        const statResult = await $`test -d ${worktree}/${entry} && echo dir || echo file`;
        if (statResult.stdout.toString().trim() === "dir") {
          trackedDirs.push(entry);
        } else {
          trackedFiles.push(entry);
        }
      } catch {
        trackedFiles.push(entry);
      }
    }
  } catch {
    // 无法列出目录
  }

  try {
    const gitFiles = await $`git -C ${worktree} ls-files`;
    configFiles = gitFiles.stdout
      .toString()
      .trim()
      .split("\n")
      .filter(Boolean);
  } catch {
    configFiles = trackedFiles;
  }

  const allItems = [...trackedDirs, ...trackedFiles, ...configFiles];
  const suggestions: IgnoreSuggestion[] = [];

  for (const rule of IGNORE_RULES) {
    const detected: string[] = [];

    for (const marker of rule.markers) {
      if (allItems.some((item) => item === marker || item.endsWith(`/${marker}`))) {
        detected.push(marker);
      }
    }

    for (const dirMarker of rule.dirMarkers) {
      if (trackedDirs.some((d) => d === dirMarker)) {
        detected.push(`${dirMarker}/`);
      }
    }

    for (const pattern of rule.patterns) {
      if (allItems.some((item) => matchSimpleGlob(item, pattern))) {
        detected.push(pattern);
      }
    }

    if (detected.length > 0) {
      const newEntries = rule.ignoreEntries.filter((e) => !existingPatterns.has(e));
      if (newEntries.length > 0) {
        suggestions.push({
          pattern: newEntries.join(", "),
          reason: rule.reason,
          category: rule.category,
          detected,
        });
      }
    }
  }

  return {
    currentIgnore,
    trackedDirs,
    trackedFiles,
    configFiles,
    suggestions,
  };
}

function matchSimpleGlob(filename: string, pattern: string): boolean {
  if (pattern === filename) return true;
  if (pattern.startsWith("*.")) {
    return filename.endsWith(pattern.slice(1));
  }
  return false;
}

export function formatIgnoreScanReport(report: IgnoreScanReport): string {
  const lines: string[] = [];

  lines.push("## .gitignore 分析报告\n");

  if (report.currentIgnore) {
    lines.push("### 当前 .gitignore\n");
    lines.push("```");
    lines.push(report.currentIgnore.trim());
    lines.push("```\n");
  } else {
    lines.push("### 当前状态\n");
    lines.push("项目中尚未创建 .gitignore 文件。\n");
  }

  lines.push("### 项目结构\n");
  lines.push(`目录: ${report.trackedDirs.join(", ") || "(无)"}`);
  lines.push(`文件: ${report.trackedFiles.join(", ") || "(无)"}\n`);

  if (report.suggestions.length === 0) {
    lines.push("### 分析结果\n");
    lines.push("当前 .gitignore 已覆盖所有检测到的需忽略项，无需修改。");
  } else {
    lines.push("### 建议新增忽略规则\n");

    const grouped = new Map<IgnoreCategory, IgnoreSuggestion[]>();
    for (const s of report.suggestions) {
      const arr = grouped.get(s.category) || [];
      arr.push(s);
      grouped.set(s.category, arr);
    }

    const categoryLabels: Record<IgnoreCategory, string> = {
      dependencies: "依赖",
      build: "构建产物",
      editor: "编辑器",
      os: "操作系统",
      runtime: "运行时",
      ai: "AI 工具",
      test: "测试",
      misc: "其他",
    };

    for (const [cat, items] of grouped) {
      lines.push(`**${categoryLabels[cat]}**\n`);
      lines.push("| 规则 | 原因 | 检测依据 |");
      lines.push("| ---- | ---- | -------- |");
      for (const item of items) {
        lines.push(
          `| \`${item.pattern}\` | ${item.reason} | ${item.detected.map((d) => `\`${d}\``).join(", ")} |`,
        );
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

export interface IgnoreWriteResult {
  success: boolean;
  message: string;
}

export async function writeGitignore(
  $: ShellExec,
  worktree: string,
  content: string,
): Promise<IgnoreWriteResult> {
  try {
    const escaped = content.replace(/'/g, "'\\''");
    await $`printf '%s\n' ${escaped} > ${worktree}/.gitignore`;
    return {
      success: true,
      message: ".gitignore 已更新。",
    };
  } catch (err: unknown) {
    const error = err as { stderr?: Stringable };
    return {
      success: false,
      message: `写入 .gitignore 失败: ${error.stderr?.toString() || "未知错误"}`,
    };
  }
}
