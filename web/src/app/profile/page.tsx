"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import BottomNavigation from "@/components/BottomNavigation";
import { authClient } from "@/lib/auth-client";
import { nullableFormText, prefectures, schoolTypes, type DemoProfile } from "@/lib/demo-data";
import { importDemoResource, saveDemoResource } from "@/lib/demo-api-client";
import styles from "./page.module.css";

function ProfileForm({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<DemoProfile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      await importDemoResource(userId, "profile");
      const response = await fetch("/api/v1/profile", { cache: "no-store" });
      if (!response.ok) throw new Error("プロフィールを読み込めませんでした。");
      const data = await response.json();
      if (active) { setProfile(data.profile); setStatus("ready"); }
    }
    load().catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [userId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = new FormData(event.currentTarget);
    const next: DemoProfile = {
      graduationYear: Number(form.get("graduationYear")),
      schoolType: String(form.get("schoolType") ?? ""),
      age: form.get("age") ? Number(form.get("age")) : null,
      schoolName: String(form.get("schoolName") ?? "").trim(),
      major: nullableFormText(form.get("major")),
      workLocation: String(form.get("workLocation") ?? ""),
      minimumMonthlySalaryYen: form.get("minimumMonthlySalaryMan") ? Number(form.get("minimumMonthlySalaryMan")) * 10_000 : null,
      gender: nullableFormText(form.get("gender")),
      hobbies: nullableFormText(form.get("hobbies")),
    };
    setSaving(true);
    try {
      await saveDemoResource(userId, "profile", next);
      setMessage("プロフィールを保存しました。");
    } catch {
      setMessage("保存できませんでした。入力内容とブラウザーの保存設定を確認してください。");
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading") return <p className={styles.notice}>プロフィールを読み込んでいます。</p>;
  if (status === "error") return <p className={styles.notice} role="alert">保存済みプロフィールを読み込めませんでした。ブラウザーの保存データを確認してください。</p>;

  return (
    <form className={styles.form} onSubmit={submit} key={`${userId}:${profile?.workLocation ?? "new"}`}>
      <h2 className={styles.sectionTitle} id="profile-form-title">基本情報と希望条件</h2>
      <fieldset className={styles.fields}>
        <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="graduation-year">卒業予定年<span className={styles.required}>必須</span></label><select className={styles.select} id="graduation-year" name="graduationYear" defaultValue={profile?.graduationYear ?? ""} required><option value="" disabled>卒業予定年を選択</option>{Array.from({ length: 8 }, (_, index) => new Date().getFullYear() + index).map((year) => <option key={year} value={year}>{year}年</option>)}</select></div>
        <div className={styles.field}><label htmlFor="school-type">学校種別<span className={styles.required}>必須</span></label><select className={styles.select} id="school-type" name="schoolType" defaultValue={profile?.schoolType ?? ""} required><option value="" disabled>学校種別を選択</option>{schoolTypes.map((type) => <option key={type} value={type}>{type}</option>)}</select></div>
        <div className={styles.field}><label htmlFor="age">年齢</label><input className={styles.input} id="age" name="age" type="number" min="15" max="100" defaultValue={profile?.age ?? ""} placeholder="例：21" /></div>
        <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="school-name">学校名<span className={styles.required}>必須</span></label><input className={styles.input} id="school-name" name="schoolName" type="text" maxLength={120} required defaultValue={profile?.schoolName ?? ""} placeholder="例：企業MBTI大学" /></div>
        <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="major">専攻・学んでいる分野</label><input className={styles.input} id="major" name="major" type="text" maxLength={120} defaultValue={profile?.major ?? ""} placeholder="例：情報工学" /></div>
        <div className={styles.field}><label htmlFor="work-location">希望勤務地<span className={styles.required}>必須</span></label><select className={styles.select} id="work-location" name="workLocation" defaultValue={profile?.workLocation ?? ""} required><option value="" disabled>都道府県を選択</option>{prefectures.map((place) => <option key={place} value={place}>{place}</option>)}</select></div>
        <div className={styles.field}><label htmlFor="minimum-salary">希望する最低月給（万円）</label><input className={styles.input} id="minimum-salary" name="minimumMonthlySalaryMan" type="number" min="0" max="1000" step="0.1" defaultValue={profile?.minimumMonthlySalaryYen === null || profile?.minimumMonthlySalaryYen === undefined ? "" : profile.minimumMonthlySalaryYen / 10_000} placeholder="例：25" /></div>
        <div className={styles.field}><label htmlFor="gender">性別</label><select className={styles.select} id="gender" name="gender" defaultValue={profile?.gender ?? ""}><option value="">回答しない</option><option value="女性">女性</option><option value="男性">男性</option><option value="その他">その他</option></select></div>
        <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="hobbies">趣味</label><textarea className={styles.textarea} id="hobbies" name="hobbies" maxLength={1000} defaultValue={profile?.hobbies ?? ""} placeholder="好きなこと、休日の過ごし方など" /></div>
      </fieldset>
      <button className={styles.submit} type="submit" disabled={saving}>プロフィールを保存する</button>
      {message && <p className={styles.saveToast} role="status">{message}</p>}
      {message.startsWith("プロフィールを保存しました") && <Link href="/diagnosis/results">保存した条件で提案を見直す</Link>}
    </form>
  );
}

export default function ProfilePage() {
  const { data: session, isPending, error } = authClient.useSession();
  return <main className={styles.page}><div className={styles.container}>
    <header className={styles.header}><Link className={styles.backLink} href="/">ホームへ戻る</Link><div className={styles.brand} aria-label="企業MBTI"><span>企</span><span>業</span><span>M</span><span>B</span><span>T</span><span>I</span></div></header>
    <section className={styles.intro} aria-labelledby="profile-title"><p className={styles.eyebrow}>YOUR PROFILE</p><h1 className={styles.title} id="profile-title">プロフィール登録</h1><p className={styles.description}>希望条件を登録すると、企業の募集条件と照合できます。</p></section>
    <section className={styles.formCard} aria-labelledby="profile-form-title">{isPending ? <p>ログイン状態を確認しています。</p> : error ? <p role="alert">ログイン状態を確認できませんでした。</p> : session ? <ProfileForm key={session.user.id} userId={session.user.id} /> : <p>プロフィールを保存するには<Link href="/login">ログイン</Link>してください。</p>}</section>
  </div><BottomNavigation active="profile" profileEnabled recommendationsHref="/saved-companies" /></main>;
}
