import kv from "@/lib/kv";
import { notFound } from "next/navigation";
import { headers } from "next/headers";

async function fetchPaste(id: string) {
  const key = `paste:${id}`;

  const nowHeader = (await headers()).get("x-test-now-ms");
  const now =
    process.env.TEST_MODE === "1" && nowHeader
      ? Number(nowHeader)
      : Date.now();

  const script = `
    local data = redis.call("GET", KEYS[1])
    if not data then return nil end

    local obj = cjson.decode(data)

    if obj.expires_at ~= nil and tonumber(ARGV[1]) >= obj.expires_at then
      return "EXPIRED"
    end

    if obj.max_views ~= nil and obj.views >= obj.max_views then
      return "LIMIT"
    end

    obj.views = obj.views + 1
    redis.call("SET", KEYS[1], cjson.encode(obj))

    return cjson.encode(obj)
  `;

  const result = await kv.eval(script, [key], [now]);

  if (!result || result === "EXPIRED" || result === "LIMIT") {
    return null;
  }

  return JSON.parse(result as string);
}

export default async function PastePage({
  params,
}: {
  params: { id: string };
}) {
  const paste = await fetchPaste(params.id);

  if (!paste) notFound();

  return (
    <main style={{ padding: "2rem" }}>
      <h1>Paste</h1>
      <pre
        style={{
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          background: "#f4f4f4",
          padding: "1rem",
        }}
      >
        {paste.content}
      </pre>
    </main>
  );
}
