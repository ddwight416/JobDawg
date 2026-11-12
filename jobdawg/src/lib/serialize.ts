/** Turns a mongoose doc into plain json */
// client components can't take ObjectId or Date objs
// so round trip it thru json to get the same shape the api returns
export function toPlain<T>(value: unknown): T {
  return JSON.parse(JSON.stringify(value)) as T;
} // toPlain
