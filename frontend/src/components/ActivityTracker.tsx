"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export default function ActivityTracker() {
    const pathname = usePathname();

    useEffect(() => {
        if (!pathname) return;

        let userId: number | null = null;
        let email: string | null = null;

        try {
            const raw = localStorage.getItem("user");
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.id) userId = Number(parsed.id);
                if (parsed?.email) email = String(parsed.email);
            }
        } catch { }

        if (!userId && !email) return;

        const timer = setTimeout(() => {
            fetch(`${API_BASE}/api/telemetry/ping`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: userId,
                    email,
                    page: pathname,
                    action_label: `Открыл ${pathname}`,
                }),
            }).catch(() => { });
        }, 250);

        return () => clearTimeout(timer);
    }, [pathname]);

    return null;
}