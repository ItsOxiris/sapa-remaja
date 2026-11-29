import Link from "next/link";
import {Icon} from "./icons";
import {fmtDateTime} from "@/lib/copy";
import type {ReferralSummary} from "@/lib/types";
export function RequestCard({r}:{r:ReferralSummary}){return <Link href={`/staff/rujukan/${r.id}`} className="sapa-row-action !items-start"><span className="sapa-row-icon"><Icon name="user"/></span><span className="min-w-0 flex-1"><span className="block font-semibold break-words">{r.requester_label}</span><span className="mt-1 block text-xs text-ink-500">{fmtDateTime(r.created_at)} · {r.item_count} item dibagikan</span><span className="mt-2 inline-block rounded-full bg-[#eee9fa] px-3 py-1 text-xs font-medium text-[#51457b]">{r.status_label}</span></span><Icon name="chevron" className="mt-2 shrink-0" size={18}/></Link>}
