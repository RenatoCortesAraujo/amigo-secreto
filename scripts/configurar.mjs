import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
let env = readFileSync(".env.example", "utf8");
for (const key of ["BETTER_AUTH_SECRET", "DELIVERY_KEY"]) {
  env = env.replace(key + "=", key + "=" + randomBytes(32).toString("hex"));
}
writeFileSync(".env.local", env, { flag: "wx", mode: 0o600 });
console.log(".env.local criado com chaves exclusivas desta instalação.");
