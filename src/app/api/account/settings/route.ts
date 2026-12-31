import { NextResponse, type NextRequest } from "next/server";
import { isExtraTime } from "@/components/account/logic";
import type { Settings } from "@/components/account/types";
import { isTextSize } from "@/components/look/lookSettings";
import { examRequest } from "@/mocks/account/http";
import { saveSettings } from "@/mocks/account/settings";
import { badRequest, reply } from "@/mocks/mock-exam/http";

/** The one setting in this body, if its value is one of the choices. */
function settingIn({ extraTime, textSize, lessMovement }: Record<string, unknown>): Partial<Settings> | null {
  if (isExtraTime(extraTime)) return { extraTime };
  if (isTextSize(textSize)) return { textSize };
  return typeof lessMovement === "boolean" ? { lessMovement } : null;
}

/** PUT { exam, extraTime: 0 | 25 | 50 } or { textSize } or { lessMovement } → { saved: true }. */
export async function PUT(request: NextRequest) {
  const asked = await examRequest(request);
  if (asked instanceof NextResponse) return asked;
  const setting = settingIn(asked.body);
  if (!setting) return badRequest();
  saveSettings(asked.account.id, setting);
  return reply({ saved: true });
}
