// Woodji: processa a fila wj_events e envia emails na hora, à equipa e ao cliente, em cada passo do pedido.
// Quem chama esta função só a faz processar a fila; o conteúdo vem sempre da base de dados.
// Um evento kind='teste' (inserido só por quem tem acesso à base de dados) envia a um administrador
// um exemplo de cada email, para rever o aspeto.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE = Deno.env.get("WJ_SITE_URL") ?? "https://vitormsgoncalves.github.io/woodji/";
const FROM = Deno.env.get("WJ_MAIL_FROM") ?? "Woodji <onboarding@resend.dev>";
const STATUS: Record<string, string> = {
  recebido: "Recebido", em_analise: "Em análise", orcamentado: "Orçamento enviado", pago: "Pagamento confirmado",
  em_producao: "Em produção", pronto: "Pronto", entregue: "Entregue", cancelado: "Cancelado",
};
const FLOW = ["recebido", "em_analise", "orcamentado", "pago", "em_producao", "pronto", "entregue"];
const SHORT = ["Recebido", "Análise", "Orçamento", "Pago", "Produção", "Pronto", "Entregue"];

// Mensagens ao cliente: título, texto, botão, etapa a mostrar na barra
const CLIENT: Record<string, [string, string, string, string]> = {
  novo: ["Recebemos o seu pedido", "Obrigado. Vamos ver as fotos e as medidas e enviar-lhe a folha de orçamento com o valor, o desenho e o prazo. Costuma levar 1 a 2 dias úteis.", "Seguir o pedido", "recebido"],
  em_analise: ["Estamos a preparar o seu orçamento", "Estamos a medir, a escolher o material e a desenhar a peça. Se faltar alguma informação, ligamos para si.", "Seguir o pedido", "em_analise"],
  orcamentado: ["O seu orçamento está pronto", "Já pode ver o valor, o desenho técnico e o prazo. Aceite e pague para a peça entrar na oficina.", "Ver e aceitar o orçamento", "orcamentado"],
  comprovativo: ["Recebemos o seu pagamento", "Estamos a confirmar o valor. Avisamos assim que a peça entrar na oficina.", "Seguir o pedido", "orcamentado"],
  pago: ["Pagamento confirmado", "Obrigado. A peça está na fila da oficina e começa em breve.", "Seguir o pedido", "pago"],
  em_producao: ["A sua peça está a ser feita", "Corte, montagem, lixa e verniz na nossa oficina. Avisamos quando estiver pronta.", "Seguir o pedido", "em_producao"],
  pronto: ["A sua peça está pronta", "Vamos ligar-lhe para combinar o dia e a hora da entrega.", "Seguir o pedido", "pronto"],
  entregue: ["Pedido entregue", "Obrigado pela confiança. Gostávamos de ver a peça em sua casa: responda a este email com uma foto.", "Ver o pedido", "entregue"],
  cancelado: ["Pedido cancelado", "A Woodji cancelou este pedido. Se tiver dúvidas, responda a este email.", "Ver o pedido", ""],
  cancelado_cliente: ["Pedido cancelado", "Cancelámos o pedido como pediu. Se foi engano, faça um pedido novo ou responda a este email.", "Ver o pedido", ""],
};
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const kz = (n: number) => new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 0 }).format(Math.round(n)) + " Kz";
const longDate = (t: number) => new Date(t).toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// deno-lint-ignore no-explicit-any
function total(q: any, vatPct: number): number {
  if (!q) return 0;
  // deno-lint-ignore no-explicit-any
  const mats = (q.items ?? []).reduce((a: number, i: any) => a + Number(i.unit || 0) * Number(i.qty || 0), 0);
  const sub = mats + Number(q.labor || 0) + Number(q.finish || 0) + Number(q.delivery || 0) - Number(q.discount || 0);
  return sub + (q.vat ? Math.round(sub * vatPct / 100) : 0);
}

/** Barra de etapas em tabela (funciona no Gmail, Outlook e telemóvel). */
function progress(step: string) {
  const idx = FLOW.indexOf(step);
  if (idx < 0) return "";
  const cells = FLOW.map((_, i) => {
    const bg = i < idx ? "#1F4A37" : i === idx ? "#F2B13A" : "#E4E6E2";
    return `<td style="padding:0 2px"><div style="height:6px;border-radius:3px;background:${bg};font-size:0;line-height:0">&nbsp;</div></td>`;
  }).join("");
  const labels = FLOW.map((_, i) => `<td style="padding:6px 2px 0;font-size:11px;text-align:center;color:${i === idx ? "#1C211E" : "#8A918B"};font-weight:${i === idx ? "700" : "400"}">${SHORT[i]}</td>`).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;margin:4px 0 20px"><tr>${cells}</tr><tr>${labels}</tr></table>`;
}

function mail(o: { title: string; lead: string; rows: [string, string][]; button: [string, string]; step?: string; highlight?: [string, string]; extra?: string; team?: boolean }) {
  const rows = o.rows.map(([k, v]) => `<tr><td style="padding:8px 16px 8px 0;color:#6F7770;vertical-align:top;white-space:nowrap;border-top:1px solid #ECEDEA">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #ECEDEA;font-weight:600">${esc(v)}</td></tr>`).join("");
  const hl = o.highlight ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px"><tr><td style="background:#FDF3DF;border-radius:12px;padding:14px 18px"><div style="font-size:13px;color:#5B4A20">${esc(o.highlight[0])}</div><div style="font-size:24px;font-weight:800;color:#1C211E;margin-top:2px">${esc(o.highlight[1])}</div></td></tr></table>` : "";
  return `<!doctype html><html lang="pt"><body style="margin:0;padding:0;background:#F3F1EC">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3F1EC"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#1C211E">
<tr><td style="background:#1F4A37;padding:18px 28px"><span style="display:inline-block;width:26px;height:26px;border-radius:7px;background:#F2B13A;vertical-align:middle"></span><span style="font-size:22px;font-weight:800;color:#FFFFFF;vertical-align:middle;margin-left:10px;letter-spacing:-.5px">woodji</span>${o.team ? `<span style="float:right;margin-top:5px;font-size:12px;color:#CFE0D6">Gestão da loja</span>` : ""}</td></tr>
<tr><td style="padding:28px 28px 8px">
<h1 style="margin:0 0 10px;font-size:26px;line-height:1.15;color:#1F4A37">${esc(o.title)}</h1>
<p style="margin:0 0 20px;font-size:16px;line-height:1.55;color:#3A403C">${esc(o.lead)}</p>
${o.step ? progress(o.step) : ""}${hl}
<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:15px;margin:0 0 8px">${rows}</table>
${o.extra ?? ""}
<p style="margin:24px 0 28px"><a href="${o.button[1]}" style="display:inline-block;background:#1F4A37;color:#FFFFFF;padding:13px 24px;border-radius:99px;text-decoration:none;font-weight:700;font-size:15px">${esc(o.button[0])}</a></p>
</td></tr>
<tr><td style="padding:16px 28px 22px;border-top:1px solid #ECEDEA;font-size:12px;line-height:1.5;color:#8A918B">${o.team ? "Recebe este email por ser administrador da Woodji." : "Móveis por medida, feitos em Luanda. Pode responder a este email se tiver dúvidas.<br>Para deixar de receber avisos por email, altere as preferências em A minha conta."}</td></tr>
</table></td></tr></table></body></html>`;
}

// deno-lint-ignore no-explicit-any
type Ctx = { o: any; who: string; phone?: string; wood: string; tot: number; leadDays?: number; delivery?: number; paidAmount?: number; detail?: string };

function clientMail(ck: string, c: Ctx) {
  const [t, b, btn, step] = CLIENT[ck];
  const rows: [string, string][] = [["Pedido", `${c.o.title}`], ["Código", c.o.code]];
  if (ck === "novo" && c.wood) rows.push(["Madeira", c.wood]);
  let highlight: [string, string] | undefined;
  if (ck === "orcamentado" && c.tot > 0) { highlight = ["Total a pagar", kz(c.tot)]; if (c.leadDays) rows.push(["Prazo", `${c.leadDays} dias depois do pagamento`]); }
  if (ck === "pago") { const v = c.paidAmount || c.tot; if (v > 0) rows.push(["Valor pago", kz(v)]); }
  if (c.delivery && ["pago", "em_producao", "pronto"].includes(ck)) highlight = ["Entrega prevista", longDate(c.delivery)];
  return { subject: `${t}: ${c.o.title}`, html: mail({ title: t, lead: b, rows, button: [btn, `${SITE}#pedido-${c.o.id}`], step, highlight }) };
}

function teamMail(kind: string, c: Ctx) {
  let subject = "", lead = "", step = "";
  switch (kind) {
    case "novo": subject = `Novo pedido ${c.o.code}: ${c.o.title}`; lead = `${c.who} pediu um orçamento. Responda em 1 a 2 dias úteis.`; step = "recebido"; break;
    case "comprovativo": subject = `Pagamento recebido, ${c.o.code}`; lead = `${c.who} pagou ou enviou o comprovativo${c.detail ? " (" + c.detail + ")" : ""}. Confirme o valor e marque como pago.`; step = "orcamentado"; break;
    case "cancelado_cliente": subject = `Pedido cancelado pelo cliente, ${c.o.code}`; lead = `${c.who} cancelou o pedido.`; break;
    default: subject = `${c.o.code} passou a ${STATUS[c.detail ?? ""] ?? c.detail}`; lead = `O pedido "${c.o.title}" de ${c.who} mudou de estado.`; step = c.detail ?? "";
  }
  const rows: [string, string][] = [["Pedido", `${c.o.title} (${c.o.code})`], ["Tipo", c.o.category], ["Cliente", c.who]];
  if (c.phone) rows.push(["Telefone", c.phone]);
  if (c.wood) rows.push(["Madeira", c.wood]);
  if (c.tot > 0 && kind !== "novo") rows.push(["Total", kz(c.tot)]);
  const extra = kind === "novo" && c.o.description ? `<p style="margin:16px 0 0;padding:14px 16px;background:#F6F6F3;border-radius:10px;font-size:15px;line-height:1.5;color:#3A403C">${esc(c.o.description)}</p>` : "";
  return { subject, html: mail({ title: subject, lead, rows, button: ["Abrir na gestão da loja", `${SITE}#admin-pedido-${c.o.id}`], step, extra, team: true }) };
}

Deno.serve(async () => {
  const key = Deno.env.get("RESEND_API_KEY");
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  if (!key) return Response.json({ ok: true, skipped: "RESEND_API_KEY em falta" });

  // Um email por destinatário: se um endereço falhar, os outros recebem na mesma.
  let last = 0;
  const send = async (to: string[], subject: string, html: string) => {
    const errs: string[] = [];
    for (const addr of to) {
      const wait = 550 - (Date.now() - last); if (wait > 0) await sleep(wait); // limite do Resend: 2 por segundo
      last = Date.now();
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: FROM, to: [addr], subject, html }),
      });
      if (!r.ok) errs.push(`${addr}: ${(await r.text()).slice(0, 200)}`);
    }
    return errs.length ? errs.join(" | ") : true;
  };

  const { data: admins } = await db.from("wj_admins").select("email");
  const adminTo = (admins ?? []).map((a) => a.email as string);
  const { data: st } = await db.from("wj_settings").select("data").eq("id", 1).maybeSingle();
  const vatPct = Number(st?.data?.vatPct ?? 14);

  const { data: events } = await db.from("wj_events").select("*").is("sent_at", null).order("id").limit(20);
  let sent = 0;
  for (const ev of events ?? []) {
    const { data: claimed } = await db.from("wj_events").update({ sent_at: new Date().toISOString() }).eq("id", ev.id).is("sent_at", null).select("id");
    if (!claimed?.length) continue;
    const errors: string[] = [];

    // Exemplos para rever o aspeto: só para um administrador.
    if (ev.kind === "teste") {
      const to = String(ev.detail || "").toLowerCase();
      if (!adminTo.map((a) => a.toLowerCase()).includes(to)) { await db.from("wj_events").update({ error: "teste: destinatário não é administrador" }).eq("id", ev.id); continue; }
      const c: Ctx = {
        o: { id: "exemplo", code: "WJ-2612-0042", title: "Roupeiro do quarto", category: "Roupeiro / closet", description: "Roupeiro de 3 portas para o quarto principal, com gavetas por dentro. Envio fotos da parede e as medidas." },
        who: "Ana Domingos", phone: "923 000 000", wood: "Mussivi", tot: 598500, leadDays: 21, delivery: Date.now() + 18 * 86400000, paidAmount: 598500, detail: "Multicaixa Express",
      };
      const list: { s: string; h: string }[] = [];
      for (const k of ["novo", "em_analise", "orcamentado", "comprovativo", "pago", "em_producao", "pronto", "entregue", "cancelado"]) {
        const m = clientMail(k, c); list.push({ s: `[Teste cliente] ${m.subject}`, h: m.html });
      }
      for (const [k, d] of [["novo", ""], ["comprovativo", ""], ["estado", "em_producao"], ["cancelado_cliente", ""]]) {
        const m = teamMail(k, { ...c, detail: d || c.detail }); list.push({ s: `[Teste equipa] ${m.subject}`, h: m.html });
      }
      for (const m of list) { const r = await send([to], m.s, m.h); if (r !== true) errors.push(r); else sent++; }
      if (errors.length) await db.from("wj_events").update({ error: errors.join(" | ").slice(0, 500) }).eq("id", ev.id);
      continue;
    }

    const { data: o } = await db.from("wj_orders").select("*").eq("id", ev.order_id).maybeSingle();
    if (!o) continue;
    const { data: p } = await db.from("wj_profiles").select("name, phone, email, prefs").eq("id", o.user_id).maybeSingle();
    const { data: a } = await db.from("wj_order_admin").select("quote, delivery_date, paid_amount").eq("order_id", o.id).maybeSingle();
    const c: Ctx = {
      o, who: p?.name || p?.email || "Cliente", phone: p?.phone, detail: ev.detail,
      wood: o.wood ? (o.wood.other ? `${o.wood.name}: ${o.wood.other}` : o.wood.name) : "",
      tot: total(a?.quote, vatPct), leadDays: a?.quote?.leadDays, delivery: a?.delivery_date ? Number(a.delivery_date) : undefined, paidAmount: a?.paid_amount ? Number(a.paid_amount) : undefined,
    };

    // 1) Equipa: todos os eventos
    const tm = teamMail(ev.kind, c);
    const r1 = await send(adminTo, tm.subject, tm.html);
    if (r1 !== true) errors.push("equipa: " + r1);

    // 2) Cliente: pedido recebido, pagamento, cancelamento e todas as mudanças de estado
    const ck = ev.kind === "estado" ? ev.detail : ev.kind;
    if (CLIENT[ck] && !(ev.kind === "estado" && ev.detail === "recebido") && p?.prefs?.emailStatus !== false) {
      let to = p?.email || "";
      if (!to) { const { data: u } = await db.auth.admin.getUserById(o.user_id); to = u?.user?.email ?? ""; }
      if (to) {
        const m = clientMail(ck, c);
        const r2 = await send([to], m.subject, m.html);
        if (r2 !== true) errors.push("cliente: " + r2);
      }
    }

    if (errors.length) await db.from("wj_events").update({ error: errors.join(" | ").slice(0, 500) }).eq("id", ev.id);
    else sent++;
  }
  return Response.json({ ok: true, sent });
});
