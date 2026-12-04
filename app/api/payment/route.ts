import { NextResponse } from "next/server";
import { admin } from "../../../lib/supabase";
import { validId } from "../../../lib/participant-auth";

export async function POST(req: Request) {
    let body;
    try { body = await req.json(); } catch { return NextResponse.json({error: "Некорректный запрос"}, {status: 400}); }
    const coupleId = body?.coupleId;
    if (!validId(coupleId)) return NextResponse.json({error: "Некорректная ссылка"}, {status: 400});
    try {
        const {data: couple, error} = await admin().from("couples").select("partner_a_completed,partner_b_completed").eq("id", coupleId).single();
        if (error || !couple) return NextResponse.json({error: "Пара не найдена"}, {status: 404});
        if (!couple.partner_a_completed || !couple.partner_b_completed) return NextResponse.json({error: "Сначала завершите оба теста"}, {status: 409});
        return NextResponse.json({confirmation_url: `/report/${coupleId}`});
    } catch { return NextResponse.json({error: "Не удалось открыть разбор. Попробуйте ещё раз"}, {status: 502}); }
}
