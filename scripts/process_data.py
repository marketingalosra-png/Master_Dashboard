#!/usr/bin/env python3
"""
Customer Intelligence Platform - Data Processing Pipeline
Reads 5 pharmacy branch Excel files, merges, cleans, normalizes,
and generates optimized JSON for the static dashboard.
"""
import openpyxl
import json
import re
import os
import datetime
from collections import defaultdict, Counter

UPLOAD_DIR = "/home/z/my-project/upload"
OUT_DIR = "/home/z/my-project/public/app/data"
os.makedirs(OUT_DIR, exist_ok=True)

# Global reference date ("today") — set dynamically in main() to max date in data
REF_DATE = datetime.datetime.now()

BRANCH_FILES = [
    ("Book1.xlsx المنشية.xlsx", "المنشية", "Al-Mansheya"),
    ("Book1.xlsxابوسليمان.xlsx", "ابوسليمان", "Abu-Suleiman"),
    ("Book1.xlsxقبلي.xlsx", "قبلي", "Qibli"),
    ("Book5.xlsx اسكوت.xlsx", "اسكوت", "Scott"),
    ("Book5.xlsx شارع10.xlsx", "شارع10", "Street-10"),
]

ARABIC_TATWEEL = "\u0640"

def normalize_arabic(text):
    if text is None:
        return ""
    s = str(text)
    s = re.sub(r"[\u064B-\u065F\u0670\u06D6-\u06ED]", "", s)
    s = s.replace(ARABIC_TATWEEL, "")
    s = s.replace("\u0622", "\u0627")
    s = s.replace("\u0623", "\u0627")
    s = s.replace("\u0625", "\u0627")
    s = s.replace("\u0671", "\u0627")
    s = s.replace("\u0649", "\u064A")
    s = s.replace("\u0629", "\u0647")
    s = re.sub(r"\s+", " ", s).strip()
    return s

def clean_display_name(text):
    if text is None:
        return ""
    s = str(text)
    s = re.sub(r"\s+", " ", s).strip()
    s = s.strip("-_.•")
    return s

PHONE_RE = re.compile(r"(01[0-9]\d{8})")

def extract_phone(text):
    if not text:
        return ""
    m = PHONE_RE.search(str(text))
    return m.group(1) if m else ""

def name_without_phone(text):
    if not text:
        return ""
    return PHONE_RE.sub("", str(text)).strip()

GENERIC_NAMES = {
    "عميل", "عميله", "عميلة", "العميل", "العميله", "العميلة",
    "cash", "cash customer", "كاش", "كاش عميل",
    "زبون", "الزبون", "الزبونه",
    "walk", "walk in", "walk-in",
    "عميل نقدي", "نقدي", "نقدى",
    "vip", "v i p",
    "مجهول", "غير معروف", "لا يوجد", "بدون اسم", "بدون",
    "null", "none", "na", "n/a", "-",
}

def is_generic_name(name):
    if not name:
        return True
    norm = normalize_arabic(name)
    if not norm:
        return True
    if re.fullmatch(r"[\d\s\W]+", norm):
        return True
    if norm in {normalize_arabic(g) for g in GENERIC_NAMES}:
        return True
    if norm.startswith("عميل") and len(norm) < 12:
        return True
    return False

def read_all_branches():
    invoices = []
    for fname, branch_ar, branch_en in BRANCH_FILES:
        path = os.path.join(UPLOAD_DIR, fname)
        wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
        ws = wb.active
        headers = None
        for row in ws.iter_rows(values_only=True):
            if headers is None:
                headers = [str(h).strip() if h else f"col{i}" for i, h in enumerate(row)]
                continue
            if row[0] is None:
                continue
            rec = dict(zip(headers, row))
            inv = {
                "sale_code": str(rec.get("كود البيع", "")),
                "is_sale": str(rec.get("مبيعات؟", "")),
                "sale_type": str(rec.get("نوعية البيع", "") or ""),
                "customer_code": str(rec.get("كود العميل", "") or ""),
                "customer_name_raw": str(rec.get("اسم العميل", "") or "").strip(),
                "date_raw": rec.get("التاريخ"),
                "date": serialize_date(rec.get("التاريخ")),
                "time": rec.get("الوقت"),
                "process_minutes": rec.get("الوقت بالدقائق لانهاء العملية"),
                "vat": float(rec.get("ضريبة القيمة المضافة") or 0),
                "total": float(rec.get("المجموع") or 0),
                "discount": float(rec.get("الخصم") or 0),
                "paid": float(rec.get("المدفوع") or 0),
                "remaining": float(rec.get("الباقى") or 0),
                "by_method": str(rec.get("بواسطة", "") or ""),
                "user": str(rec.get("المستخدم", "") or ""),
                "seller": str(rec.get("اسم البائع", "") or "").strip(),
                "warehouse": str(rec.get("المخزن", "") or ""),
                "branch": branch_ar,
                "branch_en": branch_en,
            }
            invoices.append(inv)
        wb.close()
    return invoices

def serialize_date(d):
    if d is None:
        return None
    if isinstance(d, datetime.datetime):
        return d.strftime("%Y-%m-%d")
    if isinstance(d, datetime.date):
        return d.strftime("%Y-%m-%d")
    return str(d)

def build_customer_master(invoices):
    for inv in invoices:
        raw_name = inv["customer_name_raw"]
        phone = extract_phone(raw_name)
        if not phone:
            phone = extract_phone(inv.get("customer_code", ""))
        inv["phone"] = phone
        clean_name = clean_display_name(name_without_phone(raw_name))
        if not clean_name:
            clean_name = inv.get("customer_code", "") or ""
        inv["customer_name"] = clean_name
        inv["name_norm"] = normalize_arabic(clean_name)
        inv["is_generic"] = is_generic_name(clean_name)

    groups = defaultdict(list)
    for i, inv in enumerate(invoices):
        if inv["phone"]:
            key = ("phone", inv["phone"])
        else:
            if inv["is_generic"]:
                key = ("generic", inv["branch"], inv["customer_code"])
            else:
                key = ("name", inv["name_norm"])
        groups[key].append(i)

    customers = []
    for cid, (key, idxs) in enumerate(groups.items(), start=1):
        cinvs = [invoices[i] for i in idxs]
        names = [c["customer_name"] for c in cinvs if c["customer_name"]]
        if names:
            non_generic = [n for n in names if not is_generic_name(n)]
            best = max(non_generic or names, key=len)
            display_name = clean_display_name(best)
        else:
            display_name = "عميل"
        phones = [c["phone"] for c in cinvs if c["phone"]]
        phone = phones[0] if phones else ""

        branches = sorted({c["branch"] for c in cinvs})
        codes = sorted({c["customer_code"] for c in cinvs if c["customer_code"]})

        total_sales = sum(c["total"] for c in cinvs)
        total_paid = sum(c["paid"] for c in cinvs)
        total_discount = sum(c["discount"] for c in cinvs)
        total_vat = sum(c["vat"] for c in cinvs)
        total_remaining = sum(c["remaining"] for c in cinvs)
        invoice_count = len(cinvs)
        totals = [c["total"] for c in cinvs]
        avg_invoice = total_sales / invoice_count if invoice_count else 0
        max_invoice = max(totals) if totals else 0
        min_invoice = min(totals) if totals else 0

        dates = []
        for c in cinvs:
            d = c["date_raw"]
            if isinstance(d, (datetime.datetime, datetime.date)):
                dates.append(d)
        first_purchase = min(dates) if dates else None
        last_purchase = max(dates) if dates else None

        # "today" = max purchase date in entire dataset (dynamic, not hardcoded)
        # This is set globally in main() and passed via global REF_DATE
        now = REF_DATE
        days_since_last = (now - datetime.datetime.combine(last_purchase, datetime.time.min)).days if last_purchase else None
        if days_since_last is not None and days_since_last < 0:
            days_since_last = 0

        unique_dates = sorted(set(dates))
        if len(unique_dates) >= 2:
            intervals = [(unique_dates[i] - unique_dates[i-1]).days for i in range(1, len(unique_dates))]
            avg_interval = sum(intervals) / len(intervals)
        else:
            avg_interval = None

        month_keys = {d.strftime("%Y-%m") for d in dates}
        monthly_spending = total_sales / len(month_keys) if month_keys else 0

        # Active period (days between first and last purchase)
        active_period_days = (last_purchase - first_purchase).days if first_purchase and last_purchase else 0
        # Average order frequency per month
        avg_freq_per_month = invoice_count / len(month_keys) if month_keys else 0

        # Time-of-day analysis (morning/afternoon/evening/night)
        morning = afternoon = evening = night = 0
        for c in cinvs:
            t = c["time"]
            if t and hasattr(t, "hour"):
                h = t.hour
                if 5 <= h < 12: morning += 1
                elif 12 <= h < 17: afternoon += 1
                elif 17 <= h < 21: evening += 1
                else: night += 1
        total_timed = morning + afternoon + evening + night
        morning_share = morning / total_timed if total_timed else 0
        afternoon_share = afternoon / total_timed if total_timed else 0
        evening_share = evening / total_timed if total_timed else 0
        night_share = night / total_timed if total_timed else 0
        # Preferred daypart
        shares = [("morning", morning), ("afternoon", afternoon), ("evening", evening), ("night", night)]
        preferred_daypart = max(shares, key=lambda x: x[1])[0] if total_timed else "unknown"
        # Preferred weekday
        weekday_counts = Counter()
        for c in cinvs:
            d = c["date_raw"]
            if isinstance(d, (datetime.datetime, datetime.date)):
                weekday_counts[d.strftime("%A")] += 1
        preferred_weekday = weekday_counts.most_common(1)[0][0] if weekday_counts else "unknown"

        # Median invoice
        sorted_totals = sorted(totals)
        median_invoice = sorted_totals[len(sorted_totals)//2] if sorted_totals else 0

        recency = days_since_last if days_since_last is not None else 9999
        frequency = invoice_count
        monetary = total_sales

        # RFM scores (5=best, standard convention)
        r_score = 5 if recency <= 7 else 4 if recency <= 14 else 3 if recency <= 30 else 2 if recency <= 60 else 1
        f_score = 5 if frequency >= 20 else 4 if frequency >= 10 else 3 if frequency >= 5 else 2 if frequency >= 2 else 1
        m_score = 5 if monetary >= 5000 else 4 if monetary >= 2000 else 3 if monetary >= 800 else 2 if monetary >= 200 else 1
        rfm_score = r_score + f_score + m_score

        # ===== FLAG LOGIC (matching reference DASHBOARD.zip) =====
        # one_time = exactly 1 invoice
        is_one_time = invoice_count == 1
        # repeat = 2+ invoices
        is_repeat = invoice_count >= 2
        # inactive = days since last purchase >= 30
        is_inactive = days_since_last is not None and days_since_last >= 30
        # churn_risk = days since last purchase >= 21
        is_churn_risk = days_since_last is not None and days_since_last >= 21
        # vip = high value: sales>=1500 AND invoices>=3, OR invoices>=7 (high-freq), OR sales>=2000 AND invoices>=2
        is_vip = (monetary >= 1500 and frequency >= 3) or (frequency >= 7) or (monetary >= 2000 and frequency >= 2)
        is_generic = any(invoices[i]["is_generic"] for i in idxs)

        # ===== SEGMENT LOGIC (matching reference, priority order) =====
        if is_generic:
            segment = "generic / data quality"
        elif is_one_time:
            segment = "one-time customer"
        elif is_inactive and is_repeat:
            segment = "inactive / churn risk"
        elif monetary >= 1500 and frequency >= 3:
            segment = "vip / high-value"
        elif frequency >= 7:
            segment = "high-frequency"
        elif monetary >= 2000 and frequency <= 2:
            segment = "low-frequency high-value"
        elif evening_share >= 0.5:
            segment = "evening-order heavy"
        elif night_share >= 0.5:
            segment = "night-order heavy"
        elif is_repeat:
            segment = "repeat customer"
        else:
            segment = "repeat customer"

        # Churn score (0-100, higher = more risk) — based on recency primarily
        churn = 0
        if recency > 14:
            churn += min(50, (recency - 14) / 30 * 50)
        churn += max(0, (3 - f_score) / 4) * 30
        churn += max(0, (3 - r_score) / 4) * 20
        churn = min(100, round(churn))

        # Customer score (0-100, higher = more valuable)
        score = 0
        score += (m_score / 5) * 35
        score += (f_score / 5) * 30
        score += (r_score / 5) * 35
        score = round(score)

        # CLV based on segment lifespan
        lifespan_months = {
            "vip / high-value": 18, "high-frequency": 16, "low-frequency high-value": 12,
            "repeat customer": 10, "evening-order heavy": 10, "night-order heavy": 10,
            "one-time customer": 3, "inactive / churn risk": 2,
            "generic / data quality": 6,
        }.get(segment, 6)
        clv = monthly_spending * lifespan_months

        seller_counts = Counter(c["seller"] for c in cinvs if c["seller"])
        top_sellers = [{"name": n, "count": cnt} for n, cnt in seller_counts.most_common(5)]

        branch_usage = [{"branch": b, "count": sum(1 for c in cinvs if c["branch"] == b)} for b in branches]

        # Insight text (single string, matching reference style)
        if is_generic:
            insight = "Generic or placeholder customer record; treat cautiously in analysis and CRM."
        elif is_one_time:
            insight = "One-time customer — encourage a second purchase with a welcome offer."
        elif is_inactive:
            insight = f"Inactive customer ({days_since_last}d since last purchase) — re-engagement campaign recommended."
        elif is_churn_risk:
            insight = f"Churn risk ({days_since_last}d since last purchase) — monitor and re-engage soon."
        elif is_vip:
            insight = "VIP / high-value customer — retain with personalized service and exclusive offers."
        elif frequency >= 7:
            insight = "High-frequency buyer — strong loyalty candidate."
        elif recency <= 14:
            insight = "Active recent customer — nurture into loyal segment."
        else:
            insight = "Regular repeat customer — maintain engagement."

        insights = [insight]
        recommendations = []
        if is_vip:
            recommendations.append("الحفاظ على العلاقة عبر عروض مخصصة وخدمة مميزة")
        if is_one_time:
            recommendations.append("إرسال كوبون ترحيبي لتحفيز تكرار الشراء")
        if is_inactive:
            recommendations.append("حملة إعادة تفاعل بعروض خاصة")
        if is_churn_risk and not is_inactive:
            recommendations.append("متابعة قريبة لمنع الانقطاع")
        if recency <= 14 and frequency >= 5:
            recommendations.append("برنامج ولاء لزيادة الاحتفاظ")
        if total_sales and total_discount / total_sales > 0.1:
            recommendations.append("استهدافه بعروض ترويجية مدروسة")
        if len(branches) > 1:
            recommendations.append(f"تقديم خدمة موحدة عبر {len(branches)} فروع")
        if not phone:
            recommendations.append("تحديث بيانات التواصل — لا يوجد هاتف")
        if not recommendations:
            recommendations.append("متابعة دورية لنمط الشراء")

        monthly = defaultdict(float)
        for c in cinvs:
            d = c["date_raw"]
            if isinstance(d, (datetime.datetime, datetime.date)):
                monthly[d.strftime("%Y-%m")] += c["total"]
        monthly_trend = [{"month": m, "sales": round(v, 2)} for m, v in sorted(monthly.items())]

        first_norm = invoices[idxs[0]]["name_norm"]

        cust = {
            "id": f"C{cid:05d}",
            "name": display_name,
            "name_norm": first_norm,
            "phone": phone,
            "has_phone": bool(phone),
            "is_generic": is_generic,
            "branches": branches,
            "customer_codes": codes,
            "invoice_count": invoice_count,
            "total_sales": round(total_sales, 2),
            "total_paid": round(total_paid, 2),
            "total_discount": round(total_discount, 2),
            "total_vat": round(total_vat, 2),
            "total_remaining": round(total_remaining, 2),
            "avg_invoice": round(avg_invoice, 2),
            "average_invoice": round(avg_invoice, 2),
            "median_invoice": round(median_invoice, 2),
            "max_invoice": round(max_invoice, 2),
            "min_invoice": round(min_invoice, 2),
            "first_purchase": serialize_date(first_purchase),
            "last_purchase": serialize_date(last_purchase),
            "days_since_last": days_since_last,
            "avg_purchase_interval": round(avg_interval, 1) if avg_interval else None,
            "average_days_between_purchases": round(avg_interval, 1) if avg_interval else None,
            "active_period_days": active_period_days,
            "monthly_spending": round(monthly_spending, 2),
            "average_monthly_spending": round(monthly_spending, 2),
            "average_order_frequency_per_month": round(avg_freq_per_month, 1),
            "active_months": len(month_keys),
            # Flags (matching reference concept)
            "is_repeat": is_repeat,
            "repeat_customer_flag": is_repeat,
            "is_vip": is_vip,
            "vip_flag": is_vip,
            "is_one_time": is_one_time,
            "one_time_customer_flag": is_one_time,
            "is_inactive": is_inactive,
            "inactive_flag": is_inactive,
            "is_churn_risk": is_churn_risk,
            "churn_risk_flag": is_churn_risk,
            "churn_score": churn,
            "customer_score": score,
            "r_score": r_score,
            "f_score": f_score,
            "m_score": m_score,
            "recency_score": r_score,
            "frequency_score": f_score,
            "monetary_score": m_score,
            "rfm_score": rfm_score,
            "segment": segment,
            "clv": round(clv, 2),
            # Time-of-day analysis
            "preferred_daypart": preferred_daypart,
            "preferred_weekday": preferred_weekday,
            "morning_order_share": round(morning_share, 4),
            "afternoon_order_share": round(afternoon_share, 4),
            "evening_order_share": round(evening_share, 4),
            "night_order_share": round(night_share, 4),
            "top_sellers": top_sellers,
            "top_seller": top_sellers[0]["name"] if top_sellers else "",
            "top_user": top_sellers[0]["name"] if top_sellers else "",
            "branch_usage": branch_usage,
            "monthly_trend": monthly_trend,
            "insight": insight,
            "insights": insights,
            "recommendations": recommendations,
            "invoice_refs": [invoices[i]["sale_code"] for i in idxs],
        }
        customers.append(cust)
    return customers

def build_invoice_master(invoices, customers):
    code_to_cid = {}
    for c in customers:
        for code in c["invoice_refs"]:
            code_to_cid[code] = c["id"]
    master = []
    for inv in invoices:
        master.append({
            "sale_code": inv["sale_code"],
            "customer_id": code_to_cid.get(inv["sale_code"], ""),
            "customer_name": inv["customer_name"],
            "phone": inv["phone"],
            "branch": inv["branch"],
            "sale_type": inv["sale_type"],
            "date": serialize_date(inv["date"]),
            "total": round(inv["total"], 2),
            "discount": round(inv["discount"], 2),
            "paid": round(inv["paid"], 2),
            "remaining": round(inv["remaining"], 2),
            "vat": round(inv["vat"], 2),
            "seller": inv["seller"],
            "user": inv["user"],
            "by_method": inv["by_method"],
        })
    return master

def build_summary(customers, invoices):
    total_sales = sum(c["total_sales"] for c in customers)
    total_paid = sum(c["total_paid"] for c in customers)
    total_discount = sum(c["total_discount"] for c in customers)
    total_invoices = len(invoices)
    total_customers = len(customers)
    active = sum(1 for c in customers if not c["is_inactive"] and not c["is_one_time"])
    inactive = sum(1 for c in customers if c["is_inactive"])
    repeat = sum(1 for c in customers if c["is_repeat"])
    one_time = sum(1 for c in customers if c["is_one_time"])
    vip = sum(1 for c in customers if c["is_vip"])
    churn_risk = sum(1 for c in customers if c.get("is_churn_risk"))
    avg_invoice = total_sales / total_invoices if total_invoices else 0
    avg_customer_value = total_sales / total_customers if total_customers else 0
    retention = (repeat / total_customers * 100) if total_customers else 0
    churn = (inactive / total_customers * 100) if total_customers else 0
    total_clv = sum(c["clv"] for c in customers)

    monthly = defaultdict(lambda: {"sales": 0, "invoices": 0, "customers": set()})
    for inv in invoices:
        m = inv["date"][:7] if inv["date"] else "?"
        monthly[m]["sales"] += inv["total"]
        monthly[m]["invoices"] += 1
        monthly[m]["customers"].add(inv["customer_id"])
    monthly_trend = [{
        "month": m,
        "sales": round(d["sales"], 2),
        "invoices": d["invoices"],
        "customers": len(d["customers"]),
    } for m, d in sorted(monthly.items())]

    daily = defaultdict(lambda: {"sales": 0, "invoices": 0})
    for inv in invoices:
        d = inv["date"][:10] if inv["date"] else "?"
        daily[d]["sales"] += inv["total"]
        daily[d]["invoices"] += 1
    daily_trend = [{
        "date": d,
        "sales": round(v["sales"], 2),
        "invoices": v["invoices"],
    } for d, v in sorted(daily.items())]

    weekly = defaultdict(lambda: {"sales": 0, "invoices": 0})
    for inv in invoices:
        if inv["date"]:
            dt = datetime.datetime.strptime(inv["date"][:10], "%Y-%m-%d")
            iso = dt.isocalendar()
            wk = f"{iso.year}-W{iso.week:02d}"
            weekly[wk]["sales"] += inv["total"]
            weekly[wk]["invoices"] += 1
    weekly_trend = [{
        "week": w,
        "sales": round(v["sales"], 2),
        "invoices": v["invoices"],
    } for w, v in sorted(weekly.items())]

    branch_stats = defaultdict(lambda: {"sales": 0, "invoices": 0, "customers": set()})
    for inv in invoices:
        branch_stats[inv["branch"]]["sales"] += inv["total"]
        branch_stats[inv["branch"]]["invoices"] += 1
        branch_stats[inv["branch"]]["customers"].add(inv["customer_id"])
    branches = [{
        "branch": b,
        "sales": round(d["sales"], 2),
        "invoices": d["invoices"],
        "customers": len(d["customers"]),
        "avg_invoice": round(d["sales"] / d["invoices"], 2) if d["invoices"] else 0,
    } for b, d in sorted(branch_stats.items(), key=lambda x: -x[1]["sales"])]

    seg_counts = Counter(c["segment"] for c in customers)
    segments = [{"segment": s, "count": cnt, "sales": round(sum(c["total_sales"] for c in customers if c["segment"] == s), 2)} for s, cnt in seg_counts.most_common()]

    top_customers = sorted(customers, key=lambda c: -c["total_sales"])[:20]
    top_customers_lite = [{
        "id": c["id"], "name": c["name"], "sales": c["total_sales"],
        "invoices": c["invoice_count"], "segment": c["segment"],
    } for c in top_customers]

    buckets = {"0-100": 0, "100-500": 0, "500-1000": 0, "1000-5000": 0, "5000+": 0}
    for c in customers:
        s = c["total_sales"]
        if s < 100: buckets["0-100"] += 1
        elif s < 500: buckets["100-500"] += 1
        elif s < 1000: buckets["500-1000"] += 1
        elif s < 5000: buckets["1000-5000"] += 1
        else: buckets["5000+"] += 1
    spending_buckets = [{"bucket": k, "count": v} for k, v in buckets.items()]

    sorted_cust = sorted(customers, key=lambda c: -c["total_sales"])
    top10_rev = sum(c["total_sales"] for c in sorted_cust[:10])
    top20_rev = sum(c["total_sales"] for c in sorted_cust[:20])
    top50_rev = sum(c["total_sales"] for c in sorted_cust[:50])

    abc = {"A": [], "B": [], "C": []}
    cum = 0
    for c in sorted_cust:
        cum += c["total_sales"]
        pct = cum / total_sales if total_sales else 0
        grade = "A" if pct <= 0.7 else "B" if pct <= 0.9 else "C"
        abc[grade].append(c["id"])
    abc_summary = [{"grade": g, "count": len(v), "revenue": round(sum(c["total_sales"] for c in customers if c["id"] in v), 2)} for g, v in abc.items()]

    dow_sales = defaultdict(float)
    dow_invoices = defaultdict(int)
    for inv in invoices:
        if inv["date"]:
            dt = datetime.datetime.strptime(inv["date"][:10], "%Y-%m-%d")
            dow_sales[dt.weekday()] += inv["total"]
            dow_invoices[dt.weekday()] += 1
    dow_ar = ["الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"]
    heatmap_dow = [{"day": dow_ar[i], "sales": round(dow_sales.get(i,0),2), "invoices": dow_invoices.get(i,0)} for i in range(7)]

    hour_sales = defaultdict(float)
    for inv in invoices:
        t = inv["time"]
        if t and hasattr(t, "hour"):
            hour_sales[t.hour] += inv["total"]
    heatmap_hour = [{"hour": h, "sales": round(hour_sales.get(h,0),2)} for h in range(24)]

    summary = {
        "total_sales": round(total_sales, 2),
        "total_paid": round(total_paid, 2),
        "total_discount": round(total_discount, 2),
        "total_invoices": total_invoices,
        "total_customers": total_customers,
        "active_customers": active,
        "inactive_customers": inactive,
        "repeat_customers": repeat,
        "one_time_customers": one_time,
        "vip_customers": vip,
        "churn_risk_customers": churn_risk,
        "avg_invoice": round(avg_invoice, 2),
        "avg_customer_value": round(avg_customer_value, 2),
        "total_clv": round(total_clv, 2),
        "retention_rate": round(retention, 1),
        "churn_rate": round(churn, 1),
        "top10_revenue": round(top10_rev, 2),
        "top20_revenue": round(top20_rev, 2),
        "top50_revenue": round(top50_rev, 2),
        "top10_pct": round(top10_rev / total_sales * 100, 1) if total_sales else 0,
        "monthly_trend": monthly_trend,
        "weekly_trend": weekly_trend,
        "daily_trend": daily_trend,
        "branches": branches,
        "segments": segments,
        "top_customers": top_customers_lite,
        "spending_buckets": spending_buckets,
        "abc_summary": abc_summary,
        "heatmap_dow": heatmap_dow,
        "heatmap_hour": heatmap_hour,
        "data_note": "Product/category data is not available in the source files (المنتسب 1/2 columns are empty). Top Categories and Top Products are marked as unavailable.",
        "generated_at": datetime.datetime.now().isoformat(),
    }
    return summary

def build_branch_analytics(invoices, customers):
    branch_data = defaultdict(lambda: {
        "sales": 0, "paid": 0, "discount": 0, "invoices": 0,
        "customers": set(), "repeat": 0, "vip": 0, "one_time": 0,
        "inactive": 0, "clv": 0,
        "monthly": defaultdict(float),
        "top_sellers": Counter(),
    })
    for inv in invoices:
        b = inv["branch"]
        bd = branch_data[b]
        bd["sales"] += inv["total"]
        bd["paid"] += inv["paid"]
        bd["discount"] += inv["discount"]
        bd["invoices"] += 1
        bd["customers"].add(inv["customer_id"])
        bd["top_sellers"][inv["seller"]] += 1
        if inv["date"]:
            bd["monthly"][inv["date"][:7]] += inv["total"]
    for c in customers:
        for b in c["branches"]:
            if b in branch_data:
                if c["is_repeat"]: branch_data[b]["repeat"] += 1
                if c["is_vip"]: branch_data[b]["vip"] += 1
                if c["is_one_time"]: branch_data[b]["one_time"] += 1
                if c["is_inactive"]: branch_data[b]["inactive"] += 1
                branch_data[b]["clv"] += c["clv"]
    result = []
    for b, d in branch_data.items():
        months = sorted(d["monthly"].keys())
        result.append({
            "branch": b,
            "sales": round(d["sales"], 2),
            "paid": round(d["paid"], 2),
            "discount": round(d["discount"], 2),
            "invoices": d["invoices"],
            "customers": len(d["customers"]),
            "repeat": d["repeat"],
            "vip": d["vip"],
            "one_time": d["one_time"],
            "inactive": d["inactive"],
            "clv": round(d["clv"], 2),
            "avg_invoice": round(d["sales"] / d["invoices"], 2) if d["invoices"] else 0,
            "monthly_trend": [{"month": m, "sales": round(d["monthly"][m], 2)} for m in months],
            "top_sellers": [{"name": n, "count": c} for n, c in d["top_sellers"].most_common(10)],
        })
    return sorted(result, key=lambda x: -x["sales"])

def build_data_quality(customers, invoices):
    duplicates = []
    phone_groups = defaultdict(list)
    name_groups = defaultdict(list)
    for c in customers:
        if c["phone"]:
            phone_groups[c["phone"]].append(c)
        if not c["is_generic"]:
            name_groups[c["name_norm"]].append(c)
    for phone, group in phone_groups.items():
        if len(group) > 1:
            duplicates.append({
                "type": "same_phone",
                "key": phone,
                "customers": [{"id": c["id"], "name": c["name"], "sales": c["total_sales"], "branch": c["branches"]} for c in group],
            })
    for name, group in name_groups.items():
        if len(group) > 1:
            duplicates.append({
                "type": "same_name",
                "key": name,
                "customers": [{"id": c["id"], "name": c["name"], "sales": c["total_sales"], "phone": c["phone"], "branch": c["branches"]} for c in group],
            })

    generic = [c for c in customers if c["is_generic"]]
    missing_phone = [c for c in customers if not c["has_phone"]]
    blank_names = [c for c in customers if not c["name"] or c["name"] == "عميل"]
    suspicious = [c for c in customers if c["total_sales"] < 0 or c["invoice_count"] == 0 or (c["is_generic"] and c["total_sales"] > 1000)]

    total = len(customers)
    issues = len(duplicates) + len(generic) + len(missing_phone) + len(suspicious)
    score = round(max(0, 100 - (issues / total * 100) * 1.5), 1) if total else 0

    suggestions = []
    if duplicates:
        suggestions.append(f"مراجعة {len(duplicates)} مجموعة عملاء مكررة محتملة ودمجها")
    if generic:
        suggestions.append(f"تحديث أسماء {len(generic)} عميل بأسماء عامة/غير محددة")
    if missing_phone:
        suggestions.append(f"جمع أرقام هواتف لـ {len(missing_phone)} عميل")
    if suspicious:
        suggestions.append(f"مراجعة {len(suspicious)} سجل مشبوه (قيم سالبة أو شاذة)")

    return {
        "score": score,
        "duplicates": duplicates[:200],
        "duplicates_count": len(duplicates),
        "generic": [{"id": c["id"], "name": c["name"], "sales": c["total_sales"], "invoices": c["invoice_count"], "branch": c["branches"]} for c in generic][:500],
        "generic_count": len(generic),
        "missing_phone": [{"id": c["id"], "name": c["name"], "sales": c["total_sales"], "invoices": c["invoice_count"]} for c in missing_phone][:500],
        "missing_phone_count": len(missing_phone),
        "blank_names": [{"id": c["id"], "name": c["name"], "invoices": c["invoice_count"]} for c in blank_names][:200],
        "blank_names_count": len(blank_names),
        "suspicious": [{"id": c["id"], "name": c["name"], "sales": c["total_sales"], "invoices": c["invoice_count"], "reason": "negative sales" if c["total_sales"] < 0 else "generic high value" if c["is_generic"] else "no invoices"} for c in suspicious][:200],
        "suspicious_count": len(suspicious),
        "suggestions": suggestions,
        "total_records": total,
        "total_issues": issues,
    }

def main():
    global REF_DATE
    print("Reading Excel files...")
    invoices = read_all_branches()
    print(f"  Total invoices: {len(invoices)}")

    # Set REF_DATE = max purchase date in the dataset (dynamic "today")
    all_dates = []
    for inv in invoices:
        d = inv["date_raw"]
        if isinstance(d, (datetime.datetime, datetime.date)):
            all_dates.append(d)
    REF_DATE = datetime.datetime.combine(max(all_dates), datetime.time.min) if all_dates else datetime.datetime.now()
    print(f"  Reference date (max in data): {REF_DATE.strftime('%Y-%m-%d')}")

    print("Building customer master...")
    customers = build_customer_master(invoices)
    print(f"  Total customers: {len(customers)}")

    # Enrich invoices with customer_id
    code_to_cid = {}
    for c in customers:
        for code in c["invoice_refs"]:
            code_to_cid[code] = c["id"]
    for inv in invoices:
        inv["customer_id"] = code_to_cid.get(inv["sale_code"], "")

    print("Building invoice master...")
    invoice_master = build_invoice_master(invoices, customers)

    print("Building executive summary...")
    summary = build_summary(customers, invoices)

    print("Building branch analytics...")
    branch_analytics = build_branch_analytics(invoices, customers)

    print("Building data quality report...")
    dq = build_data_quality(customers, invoices)

    def write(name, data, pretty=False):
        path = os.path.join(OUT_DIR, name)
        with open(path, "w", encoding="utf-8") as f:
            if pretty:
                json.dump(data, f, ensure_ascii=False, indent=2)
            else:
                json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        size = os.path.getsize(path) / 1024
        print(f"  Wrote {name} ({size:.0f} KB)")

    write("customers.json", customers)
    write("invoices.json", invoice_master)
    write("summary.json", summary, pretty=True)
    write("branches.json", branch_analytics, pretty=True)
    write("data-quality.json", dq, pretty=True)

    print("\nDone! Data files written to", OUT_DIR)

if __name__ == "__main__":
    main()
