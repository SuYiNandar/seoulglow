import type { ReactNode } from "react";
import { authErrorClass, authInfoClass } from "./styles";

type AuthNoticeProps = {
  kind: "info" | "error";
  children: ReactNode;
};

export default function AuthNotice({ kind, children }: AuthNoticeProps) {
  return (
    <p
      role={kind === "info" ? "status" : "alert"}
      className={`mt-6 ${kind === "info" ? authInfoClass : authErrorClass}`}
    >
      {children}
    </p>
  );
}
