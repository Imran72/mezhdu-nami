"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { ScoreResult } from "../../../lib/scoring";
import { trackMetricaGoal } from "../../../lib/yandex-metrica";
import { StoryArt, StoryCard, StoryHeader, StoryHeading, StoryState } from "../../story";

type Result = Pick<ScoreResult, "scores" | "highlights"> & {
    waiting?: boolean;
    couple: {
        partner_a_name?: string | null;
        partner_b_name?: string | null;
        paid?: boolean;
    };
};

export default function ResultPage() {
    const { coupleId } = useParams<{ coupleId: string }>();
    const router = useRouter();
    const reportUrl = `/report/${coupleId}`;
    const [data, setData] = useState<Result>();
    const [error, setError] = useState("");

    useEffect(() => {
        const request = new AbortController();
        async function loadResult() {
            try {
                const response = await fetch(`/api/report?id=${encodeURIComponent(coupleId)}`, {
                    cache: "no-store",
                    signal: request.signal,
                });
                if (!response.ok) throw new Error("Не удалось загрузить результат.");
                const result: Result = await response.json();
                if (request.signal.aborted) return;
                if (result.waiting) {
                    router.replace(`/waiting/${coupleId}`);
                    return;
                }
                setData(result);
            } catch {
                if (!request.signal.aborted) setError("Не удалось загрузить результат.");
            }
        }
        loadResult();
        return () => request.abort();
    }, [coupleId, router]);

    if (error) return <StoryState>{error}</StoryState>;
    if (!data) return <StoryState>Сравниваем ваши ответы…</StoryState>;

    const nameA = data.couple.partner_a_name || "Первый участник";
    const nameB = data.couple.partner_b_name || "Второй участник";

    const { sameAnswers, closeAnswers, differentAnswers } = data.scores;
    const match = data.highlights.same[0];
    const difference = data.highlights.different[0] ?? data.highlights.close[0];
    return (
        <main className="story story-result">
            <StoryHeader coral />
            <p className="story-pill story-names">{nameA} + {nameB}</p>
            <StoryHeading scene="result" />
            <StoryArt scene="result" />
            <div className="story-stats">
                <span className="story-pill">✓ Совпали: {sameAnswers}</span>
                <span className="story-pill story-pill-peach"><span aria-hidden="true">ϟ </span>Есть различия: {closeAnswers + differentAnswers}</span>
            </div>
            {match && <StoryCard icon="♡" title="На одной волне" lilac><p>{match.question}</p><p>Оба выбрали «{match.labelA}».</p></StoryCard>}
            {difference && <StoryCard icon="☏" title="Есть что обсудить"><p>{difference.question}</p></StoryCard>}
            <section className="story-callout">
                <h2>Хотите разобраться глубже?</h2>
                <Link
                    href={reportUrl}
                    className="story-button"
                    onClick={() => {
                        trackMetricaGoal("full_report_clicked");
                        void fetch("/api/full-report-click", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ coupleId }),
                            keepalive: true,
                        }).catch(() => {});
                    }}
                >
                    Открыть полный разбор бесплатно →
                </Link>
            </section>
        </main>
    );
}
