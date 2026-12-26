// ทุกฟังก์ชันที่คุยกับ API อยู่ไฟล์นี้ที่เดียว component ไม่เรียก fetch เอง
// อย่าลืม export หน้าฟังก์ชัน
//
// CP1
//   - getItems(): Promise<Equipment[]>   GET /api/items
//     ตรวจ res.ok ถ้าไม่ใช่ให้ throw new Error(`โหลดไม่สำเร็จ (${res.status})`)
//
// CP3 (ถ้า res.ok เป็น false ให้ throw ข้อความจาก server คือ body.message)
//   - addRequest(name)              POST   /api/items             ส่ง { name }
//   - borrowRequest(id, userId)     POST   /api/items/:id/borrow  ส่ง { userId }
//   - returnRequest(id)             POST   /api/items/:id/return
//   - removeRequest(id)             DELETE /api/items/:id
//   ทำสำเร็จแล้ว server ตอบ 204 ไม่มีเนื้อหา (ยกเว้นเพิ่ม) จึงไม่ต้อง res.json()

import type { Equipment } from "./types";

function isEquipment(value: unknown): value is Equipment {
  if (typeof value !== "object" || value === null) return false;
  if (!("id" in value) || typeof value.id !== "number") return false;
  if (!("name" in value) || typeof value.name !== "string") return false;
  if (!("status" in value) || (value.status !== "available" && value.status !== "borrowed")) {
    return false;
  }
  if (
    "borrowedBy" in value &&
    value.borrowedBy !== undefined &&
    typeof value.borrowedBy !== "string"
  ) {
    return false;
  }
  return true;
}

export async function getItems(): Promise<Equipment[]> {
  const res = await fetch("/api/items");
  if (!res.ok) {
    throw new Error(`โหลดไม่สำเร็จ (${res.status})`);
  }
  const data: unknown = await res.json();
  if (!Array.isArray(data) || !data.every(isEquipment)) {
    throw new Error("รูปแบบข้อมูลจาก server ไม่ถูกต้อง");
  }
  return data;
}

async function readErrorMessage(res: Response): Promise<string | undefined> {
  try {
    const body: unknown = await res.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "message" in body &&
      typeof body.message === "string"
    ) {
      return body.message;
    }
  } catch {
    // คำตอบไม่ใช่ JSON
  }
  return undefined;
}

async function ensureOk(res: Response, fallback: string): Promise<void> {
  if (!res.ok) {
    const message = await readErrorMessage(res);
    throw new Error(message ?? fallback);
  }
}

export async function addRequest(name: string): Promise<void> {
  const res = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  await ensureOk(res, `เพิ่มไม่สำเร็จ (${res.status})`);
}

export async function borrowRequest(id: number, userId: string): Promise<void> {
  const res = await fetch(`/api/items/${id}/borrow`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId }),
  });
  await ensureOk(res, `ยืมไม่สำเร็จ (${res.status})`);
}

export async function returnRequest(id: number): Promise<void> {
  const res = await fetch(`/api/items/${id}/return`, {
    method: "POST",
  });
  await ensureOk(res, `คืนไม่สำเร็จ (${res.status})`);
}

export async function removeRequest(id: number): Promise<void> {
  const res = await fetch(`/api/items/${id}`, {
    method: "DELETE",
  });
  await ensureOk(res, `ลบไม่สำเร็จ (${res.status})`);
}
