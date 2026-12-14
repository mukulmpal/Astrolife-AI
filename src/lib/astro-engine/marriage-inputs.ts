import { classifyZodiacPada } from "./zodiac-pada";

export function navamshaIndex(lon: number): number {
  return classifyZodiacPada(lon).padaIndex % 12;
}

export function resolveMarriageGender(value: unknown): "male" | "female" | undefined {
  const gender = typeof value === "string" ? value.trim().toLowerCase() : "";
  return gender === "male" || gender === "female" ? gender : undefined;
}
