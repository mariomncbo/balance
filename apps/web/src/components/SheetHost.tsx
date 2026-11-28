import { lazy, Suspense } from "react";
import { useSheet } from "../state/SheetContext";
import { AddMenu } from "./AddMenu";
import { AIInputBar } from "./AIInputBar";

const AccountSheet = lazy(() => import("../sheets/AccountSheet"));
const MovementSheet = lazy(() => import("../sheets/MovementSheet"));
const RecurringSheet = lazy(() => import("../sheets/RecurringSheet"));
const ScanSheet = lazy(() => import("../sheets/ScanSheet"));
const TotalSheet = lazy(() => import("../sheets/TotalSheet"));
const ProfileSheet = lazy(() => import("../sheets/ProfileSheet"));
const DeleteAccountSheet = lazy(() => import("../sheets/DeleteAccountSheet"));
const GoalSheet = lazy(() => import("../sheets/GoalSheet"));
const GoalDetailSheet = lazy(() => import("../sheets/GoalDetailSheet"));

/** Dibuja la hoja que esté abierta, por encima de cualquier pantalla. */
export function SheetHost() {
  const { sheet } = useSheet();
  if (!sheet) return null;
  return (
    <Suspense fallback={null}>
      {sheet.kind === "menu" && <AddMenu />}
      {sheet.kind === "account" && <AccountSheet key={sheet.id ?? "new"} id={sheet.id} local={sheet.local} />}
      {sheet.kind === "movement" && (
        <MovementSheet
          key={sheet.id ?? (sheet.draft ? `draft-${sheet.draft.concept}-${sheet.draft.amount}` : "new")}
          id={sheet.id}
          draft={sheet.draft}
        />
      )}
      {sheet.kind === "total" && <TotalSheet />}
      {sheet.kind === "ai" && <AIInputBar />}
      {sheet.kind === "scan" && <ScanSheet />}
      {sheet.kind === "profile" && <ProfileSheet />}
      {sheet.kind === "deleteAccount" && <DeleteAccountSheet />}
      {sheet.kind === "goal" && <GoalSheet key={sheet.id ?? "new"} id={sheet.id} />}
      {sheet.kind === "goalDetail" && <GoalDetailSheet key={sheet.id} id={sheet.id} />}
      {sheet.kind === "recurring" && <RecurringSheet key={sheet.id ?? "new"} id={sheet.id} />}
    </Suspense>
  );
}
