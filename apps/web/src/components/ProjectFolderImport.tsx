import type { EnvironmentId, ProjectFolderImportResult } from "@t3tools/contracts";
import { useAtomValue } from "@effect/atom-react";
import { T, useGT, plural, part } from "gt-react";
import { useState } from "react";
import { projectEnvironment } from "../state/projects";
import { useAtomCommand } from "../state/use-atom-command";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";

export function ProjectFolderImport({
  environmentId,
  preview,
  onBack,
  onDone,
}: {
  environmentId: EnvironmentId;
  preview: ProjectFolderImportResult;
  onBack: () => void;
  onDone: () => void;
}) {
  const gt = useGT();
  const [selected, setSelected] = useState(
    () =>
      new Set(
        preview.entries.filter((entry) => entry.status === "ready").map((entry) => entry.path),
      ),
  );
  const [result, setResult] = useState<ProjectFolderImportResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const allowed = useAtomValue(projectEnvironment.importFolder.permissionAtom(environmentId));
  const importFolder = useAtomCommand(projectEnvironment.importFolder, { reportFailure: false });
  const entries =
    result === null
      ? preview.entries
      : preview.entries.map(
          (entry) =>
            result.entries.find((item) => item.path === entry.path) ?? {
              ...entry,
              status:
                entry.status === "unavailable" ? ("unavailable" as const) : ("skipped" as const),
              reason: entry.reason ?? gt`Not selected`,
            },
        );
  const count = selected.size;
  const added = entries.filter((entry) => entry.status === "added").length;
  const skipped = entries.filter((entry) => entry.status === "skipped").length;
  const failed = entries.filter(
    (entry) => entry.status === "failed" || entry.status === "unavailable",
  ).length;

  async function submit() {
    if (pending || !allowed || count === 0) return;
    setPending(true);
    setError(false);
    const answer = await importFolder({
      environmentId,
      input: {
        parentPath: preview.parentPath,
        selections: preview.entries
          .filter((entry) => selected.has(entry.path))
          .map(({ path, workspaceRoot }) => ({ path, workspaceRoot })),
      },
    });
    setPending(false);
    if (answer._tag === "Failure") {
      setError(true);
      return;
    }
    setResult(answer.value);
  }

  return (
    <section aria-label={gt`Add projects from folder`} className="flex min-h-0 flex-col">
      <div className="space-y-1 border-b px-4 py-3">
        <h2 className="text-sm font-medium">
          <T>Add projects from folder</T>
        </h2>
        <p className="break-all text-xs text-muted-foreground">{preview.parentPath}</p>
        <p role="status" className="text-xs text-muted-foreground">
          {result !== null
            ? gt`${{ added }} added, ${{ skipped }} skipped, ${{ failed }} unavailable or failed`
            : gt`Select the folders to add. Existing projects will be skipped.`}
        </p>
      </div>
      <div className="max-h-80 overflow-y-auto p-2">
        {entries.length === 0 ? (
          <p className="p-2 text-sm text-muted-foreground">
            <T>No visible folders found.</T>
          </p>
        ) : (
          entries.map((entry) => (
            <label key={entry.path} className="flex items-start gap-3 rounded-md px-2 py-2">
              {result === null ? (
                <Checkbox
                  aria-label={entry.name}
                  checked={selected.has(entry.path)}
                  disabled={pending || entry.status !== "ready"}
                  onCheckedChange={(checked) =>
                    setSelected((current) => {
                      const next = new Set(current);
                      if (checked) next.add(entry.path);
                      else next.delete(entry.path);
                      return next;
                    })
                  }
                />
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block break-all text-sm">{entry.name}</span>
                {entry.reason !== null ? (
                  <span className="block text-xs text-muted-foreground">{entry.reason}</span>
                ) : entry.status === "added" ? (
                  <span className="block text-xs text-muted-foreground">
                    <T>Added</T>
                  </span>
                ) : null}
              </span>
            </label>
          ))
        )}
      </div>
      {error ? (
        <p role="alert" className="px-4 py-2 text-sm text-destructive">
          <T>
            The import could not finish. Go back and review the folder again to see which projects
            were added.
          </T>
        </p>
      ) : null}
      <div
        className={
          result === null
            ? "flex items-center justify-between gap-2 border-t px-4 py-3"
            : "flex items-center justify-end gap-2 border-t px-4 py-3"
        }
      >
        {result === null ? (
          <>
            <Button variant="ghost" disabled={pending} onClick={onBack} autoFocus>
              <T>Back</T>
            </Button>
            <Button
              disabled={pending || !allowed || count === 0 || error}
              onClick={() => void submit()}
            >
              {pending
                ? gt`Adding projects…`
                : gt`${plural({ count }, { one: part`Add ${{ count }} project`, other: part`Add ${{ count }} projects` })}`}
            </Button>
          </>
        ) : (
          <Button onClick={onDone} autoFocus>
            <T>Done</T>
          </Button>
        )}
      </div>
    </section>
  );
}
