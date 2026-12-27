"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useParams } from "next/navigation";
import Link from "next/link";
import { adminFetch } from "@/lib/api";
import { useAccess } from "@/lib/access";
import { scrollToEditForm } from "@/lib/scroll-to-form";
import { validateImageFile } from "@/lib/upload-validation";

const API = process.env.NEXT_PUBLIC_CEY_WEBSITE_URL ?? "http://localhost:3000";

interface Structure { slug: string; id_sigle: string; full_name: string; public_cible: string; rendez_vous: string; description: string; mission: string; photo_principale: string | null; photo_bureau: string | null; }
interface Activite { id: string; title: string; date: string; description: string; photo: string | null; type: "upcoming" | "past"; ordre: number; }
interface BureauMember { id: string; role: string; nom: string; mission: string; photo: string | null; ordre: number; }
interface GaleriePhoto { id: string; url: string; ordre: number; }

const emptyActivite = { title: "", date: "", description: "", photo: null as string | null, type: "upcoming" as "upcoming" | "past", ordre: 1 };
const emptyBureau = { role: "", nom: "", mission: "", photo: null as string | null, ordre: 1 };

export default function StructureDetailPage() {
  const { canWrite, canDeleteContent } = useAccess();
  const { slug } = useParams<{ slug: string }>();
  const [structure, setStructure] = useState<Structure | null>(null);
  const [activites, setActivites] = useState<Activite[]>([]);
  const [bureau, setBureau] = useState<BureauMember[]>([]);
  const [galerie, setGalerie] = useState<GaleriePhoto[]>([]);
  const [infoForm, setInfoForm] = useState({ full_name: "", public_cible: "", rendez_vous: "", description: "", mission: "" });
  const [activiteForm, setActiviteForm] = useState(emptyActivite);
  const [editingActivite, setEditingActivite] = useState<string | null>(null);
  const [bureauForm, setBureauForm] = useState(emptyBureau);
  const [editingBureau, setEditingBureau] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(false);

  const principaleRef = useRef<HTMLInputElement>(null);
  const bureauImgRef = useRef<HTMLInputElement>(null);
  const activitePhotoRef = useRef<HTMLInputElement>(null);
  const bureauPhotoRef = useRef<HTMLInputElement>(null);
  const galerieRef = useRef<HTMLInputElement>(null);

  async function load() {
    const [s, a, b, g] = await Promise.all([
      adminFetch(`${API}/api/admin/structures`).then((r) => r.json()),
      adminFetch(`${API}/api/admin/structure-activites?slug=${slug}`).then((r) => r.json()),
      adminFetch(`${API}/api/admin/structure-bureau?slug=${slug}`).then((r) => r.json()),
      adminFetch(`${API}/api/admin/structure-galerie?slug=${slug}`).then((r) => r.json()),
    ]);
    const found = s.find((x: Structure) => x.slug === slug);
    if (found) {
      setStructure(found);
      setInfoForm({ full_name: found.full_name, public_cible: found.public_cible, rendez_vous: found.rendez_vous, description: found.description, mission: found.mission });
    }
    setActivites(Array.isArray(a) ? a : []);
    setBureau(Array.isArray(b) ? b : []);
    setGalerie(Array.isArray(g) ? g : []);
  }

  useEffect(() => {
    void (async () => { await load(); })();
    // Le slug est la seule valeur externe nécessaire au chargement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function uploadFile(file: File, folder: string): Promise<string | null> {
    const validationError = validateImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      return null;
    }
    setUploadError("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", `cey/structures/${folder}`);
    const res = await adminFetch(`${API}/api/admin/upload`, { method: "POST", body: fd });
    const data = await res.json();
    return data.url ?? null;
  }

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await adminFetch(`${API}/api/admin/structures`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, ...infoForm }) });
    await load();
    setSaving(false);
  }

  async function handleUploadPrincipale(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading("principale");
    const url = await uploadFile(file, slug);
    if (url) await adminFetch(`${API}/api/admin/structures`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, photo_principale: url }) });
    await load(); setUploading(null);
  }

  async function handleUploadBureauImg(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading("bureau_img");
    const url = await uploadFile(file, slug);
    if (url) await adminFetch(`${API}/api/admin/structures`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, photo_bureau: url }) });
    await load(); setUploading(null);
  }

  async function handleSubmitActivite(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    const currentPhoto = activiteForm.photo;
    if (editingActivite) {
      await adminFetch(`${API}/api/admin/structure-activites`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editingActivite, ...activiteForm, photo: currentPhoto }) });
      setEditingActivite(null);
    } else {
      await adminFetch(`${API}/api/admin/structure-activites`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structure_slug: slug, ...activiteForm, photo: currentPhoto }) });
    }
    setActiviteForm(emptyActivite);
    if (activitePhotoRef.current) activitePhotoRef.current.value = "";
    await load(); setSaving(false);
  }

  async function handleUploadActivitePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading("activite_photo");
    const url = await uploadFile(file, slug);
    if (url) setActiviteForm((f) => ({ ...f, photo: url }));
    setUploading(null);
  }

  async function handleDeleteActivite(id: string) {
    await adminFetch(`${API}/api/admin/structure-activites`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  async function handleSubmitBureau(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    if (editingBureau) {
      await adminFetch(`${API}/api/admin/structure-bureau`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editingBureau, ...bureauForm }) });
      setEditingBureau(null);
    } else {
      await adminFetch(`${API}/api/admin/structure-bureau`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structure_slug: slug, ...bureauForm }) });
    }
    setBureauForm(emptyBureau); await load(); setSaving(false);
  }

  async function handleUploadBureauPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading("bureau_photo");
    const url = await uploadFile(file, slug);
    if (url) setBureauForm((f) => ({ ...f, photo: url }));
    setUploading(null);
  }

  async function handleDeleteBureau(id: string) {
    await adminFetch(`${API}/api/admin/structure-bureau`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  function startEditActivite(activite: Activite) {
    setEditingActivite(activite.id);
    setActiviteForm({ title: activite.title, date: activite.date, description: activite.description, photo: activite.photo, type: activite.type, ordre: activite.ordre });
    scrollToEditForm("structure-activite-edit-form");
  }

  function startEditBureau(member: BureauMember) {
    setEditingBureau(member.id);
    setBureauForm({ role: member.role, nom: member.nom, mission: member.mission, photo: member.photo, ordre: member.ordre });
    scrollToEditForm("structure-bureau-edit-form");
  }

  async function handleUploadGalerie(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []); if (!files.length) return;
    setUploading("galerie");
    for (const file of files) {
      const url = await uploadFile(file, slug);
      if (url) await adminFetch(`${API}/api/admin/structure-galerie`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structure_slug: slug, url, ordre: galerie.length + 1 }) });
    }
    await load(); setUploading(null);
  }

  async function handleDeleteGalerie(id: string) {
    await adminFetch(`${API}/api/admin/structure-galerie`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }

  if (!structure) return <p className="text-sm text-[var(--text-muted)] animate-pulse p-8">Chargement...</p>;

  const upcoming = activites.filter((a) => a.type === "upcoming");
  const past = activites.filter((a) => a.type === "past");

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link href="/structures" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">← Retour aux structures</Link>
        <span className="text-[var(--text-muted)]">/</span>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{structure.id_sigle}</h1>
        <span className="text-sm text-[var(--text-secondary)] hidden sm:inline-block">— {structure.full_name}</span>
      </div>

      {/* Infos générales */}
      <div className="content-card">
        <h2 className="font-semibold text-[var(--text-primary)] mb-4">Informations générales</h2>
        <form onSubmit={handleSaveInfo} className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Nom complet de la structure</label>
            <input value={infoForm.full_name} onChange={(e) => setInfoForm({ ...infoForm, full_name: e.target.value })} placeholder="Ex: Jeunesse des Assemblées de Dieu" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Public cible</label>
            <input value={infoForm.public_cible} onChange={(e) => setInfoForm({ ...infoForm, public_cible: e.target.value })} placeholder="Ex: Adolescents & jeunes" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div>
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Jour & heure du rendez-vous</label>
            <input value={infoForm.rendez_vous} onChange={(e) => setInfoForm({ ...infoForm, rendez_vous: e.target.value })} placeholder="Ex: Samedi · 15h00" className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          </div>
          <div className="col-span-2">
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Description — présentation générale de la structure</label>
            <textarea value={infoForm.description} onChange={(e) => setInfoForm({ ...infoForm, description: e.target.value })} placeholder="Ex: La structure de la jeunesse..." rows={2} className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] resize-none transition-colors" />
          </div>
          <div className="col-span-2">
            <label className="block text-sm text-[var(--text-secondary)] mb-1">Mission — rôle et objectifs de la structure</label>
            <textarea value={infoForm.mission} onChange={(e) => setInfoForm({ ...infoForm, mission: e.target.value })} placeholder="Ex: Elle organise les rencontres..." rows={2} className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] resize-none transition-colors" />
          </div>
          {canWrite && <button type="submit" disabled={saving} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50 col-span-2 mt-2">Sauvegarder les informations</button>}
        </form>
      </div>

      {/* Photo principale */}
      <div className="content-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-[var(--text-primary)]">Photo principale</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">Affichée à côté du bouton &quot;Rejoindre cette structure&quot;</p>
          </div>
          {canWrite && (
          <>
          <input ref={principaleRef} type="file" accept="image/*" onChange={handleUploadPrincipale} className="hidden" />
          <button onClick={() => principaleRef.current?.click()} disabled={uploading === "principale"} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">
            {uploading === "principale" ? "Upload..." : structure.photo_principale ? "Remplacer" : "+ Ajouter"}
          </button>
          {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
          </>
          )}
        </div>
        {structure.photo_principale ? (
          <Image src={structure.photo_principale} alt="principale" width={640} height={208} className="w-full max-w-lg h-52 object-cover rounded-lg border border-[var(--border-subtle)]" />
        ) : (
          <div className="w-full max-w-lg h-52 rounded-lg bg-[var(--bg-input)] border-2 border-dashed border-[var(--border-subtle)] flex items-center justify-center text-sm text-[var(--text-muted)]">Aucune photo</div>
        )}
      </div>

      {/* Activités */}
      <div className="content-card">
        <h2 className="font-semibold text-[var(--text-primary)] mb-4">Activités</h2>
        {canWrite && <form id="structure-activite-edit-form" onSubmit={handleSubmitActivite} className="grid grid-cols-2 gap-3 mb-6 scroll-mt-6">
          <input value={activiteForm.title} onChange={(e) => setActiviteForm({ ...activiteForm, title: e.target.value })} placeholder="Titre" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input value={activiteForm.date} onChange={(e) => setActiviteForm({ ...activiteForm, date: e.target.value })} placeholder="Date (ex: Sam. 12 juillet)" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <textarea value={activiteForm.description} onChange={(e) => setActiviteForm({ ...activiteForm, description: e.target.value })} placeholder="Description" rows={2} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] col-span-2 resize-none transition-colors" />
          <select value={activiteForm.type} onChange={(e) => setActiviteForm({ ...activiteForm, type: e.target.value as "upcoming" | "past" })} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors">
            <option value="upcoming">À venir</option>
            <option value="past">Passée</option>
          </select>
          <div className="flex items-center gap-2">
            <input ref={activitePhotoRef} type="file" accept="image/*" onChange={handleUploadActivitePhoto} className="hidden" />
            <button type="button" onClick={() => activitePhotoRef.current?.click()} className="border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm hover:bg-[var(--bg-surface-hover)] transition-colors">{uploading === "activite_photo" ? "Upload..." : "Photo"}</button>
            {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
            {activiteForm.photo && <Image src={activiteForm.photo} alt="" width={40} height={40} className="w-10 h-10 rounded object-cover border border-[var(--border-subtle)]" />}
          </div>
          <div className="flex gap-2 col-span-2 mt-2">
            <button type="submit" disabled={saving} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{editingActivite ? "Mettre à jour" : "Ajouter"}</button>
            {editingActivite && <button type="button" onClick={() => { setEditingActivite(null); setActiviteForm(emptyActivite); }} className="px-4 py-2 rounded-lg text-sm border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors">Annuler</button>}
          </div>
        </form>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {upcoming.length > 0 && (
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-[var(--accent-blue)] mb-2">À venir</p>
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
                {upcoming.map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-3 hover:bg-[var(--bg-surface-hover)] transition-colors">
                    <div className="flex items-center gap-3">
                      {a.photo && <Image src={a.photo} alt="" width={40} height={40} className="w-10 h-10 rounded object-cover border border-[var(--border-subtle)]" />}
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">{a.title}</p>
                        <p className="text-sm text-[var(--text-secondary)]">{a.date}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {canWrite && <button onClick={() => startEditActivite(a)} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Modifier</button>}
                      {canDeleteContent && <button onClick={() => handleDeleteActivite(a.id)} className="text-sm text-[var(--danger)] hover:text-[var(--danger-hover)] transition-colors">Supprimer</button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {past.length > 0 && (
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-[var(--accent-pink)] mb-2">Passées</p>
              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
                {past.map((a) => (
                  <div key={a.id} className="flex items-center justify-between p-3 hover:bg-[var(--bg-surface-hover)] transition-colors">
                    <div className="flex items-center gap-3">
                      {a.photo && <Image src={a.photo} alt="" width={40} height={40} className="w-10 h-10 rounded object-cover border border-[var(--border-subtle)]" />}
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">{a.title}</p>
                        <p className="text-sm text-[var(--text-secondary)]">{a.date}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {canWrite && <button onClick={() => startEditActivite(a)} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Modifier</button>}
                      {canDeleteContent && <button onClick={() => handleDeleteActivite(a.id)} className="text-sm text-[var(--danger)] hover:text-[var(--danger-hover)] transition-colors">Supprimer</button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bureau */}
      <div className="content-card">
        <h2 className="font-semibold text-[var(--text-primary)] mb-4">Bureau de la structure</h2>

        {/* Photo du bureau */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-[var(--text-primary)] font-medium">Photo d&apos;ensemble du bureau</p>
            <p className="text-sm text-[var(--text-secondary)]">Affichée dans la section &quot;Ils la conduisent&quot;</p>
          </div>
          {canWrite && (
          <>
          <input ref={bureauImgRef} type="file" accept="image/*" onChange={handleUploadBureauImg} className="hidden" />
          <button onClick={() => bureauImgRef.current?.click()} disabled={uploading === "bureau_img"} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">
            {uploading === "bureau_img" ? "Upload..." : structure.photo_bureau ? "Remplacer" : "+ Ajouter"}
          </button>
          {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
          </>
          )}
        </div>
        {structure.photo_bureau && <Image src={structure.photo_bureau} alt="bureau" width={640} height={176} className="w-full max-w-lg h-44 object-cover rounded-lg border border-[var(--border-subtle)] mb-6" />}

        {/* Membres du bureau */}
        {canWrite && <form id="structure-bureau-edit-form" onSubmit={handleSubmitBureau} className="grid grid-cols-2 gap-3 mb-6 scroll-mt-6">
          <input value={bureauForm.role} onChange={(e) => setBureauForm({ ...bureauForm, role: e.target.value })} placeholder="Rôle (ex: Responsable)" required className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <input value={bureauForm.nom} onChange={(e) => setBureauForm({ ...bureauForm, nom: e.target.value })} placeholder="Nom complet" className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] transition-colors" />
          <textarea value={bureauForm.mission} onChange={(e) => setBureauForm({ ...bureauForm, mission: e.target.value })} placeholder="Mission / description du rôle" rows={2} className="bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent-purple)] col-span-2 resize-none transition-colors" />
          <div className="flex items-center gap-2">
            <input ref={bureauPhotoRef} type="file" accept="image/*" onChange={handleUploadBureauPhoto} className="hidden" />
            <button type="button" onClick={() => bureauPhotoRef.current?.click()} className="border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-lg px-3 py-2 text-sm hover:bg-[var(--bg-surface-hover)] transition-colors">{uploading === "bureau_photo" ? "Upload..." : "Photo"}</button>
            {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
            {bureauForm.photo && <Image src={bureauForm.photo} alt="" width={40} height={40} className="w-10 h-10 rounded-full object-cover border border-[var(--border-subtle)]" />}
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">{editingBureau ? "Mettre à jour" : "Ajouter"}</button>
            {editingBureau && <button type="button" onClick={() => { setEditingBureau(null); setBureauForm(emptyBureau); }} className="px-4 py-2 rounded-lg text-sm border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors">Annuler</button>}
          </div>
        </form>}

        <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-lg overflow-hidden">
          {bureau.length === 0 && <p className="text-sm text-[var(--text-muted)] p-4">Aucun membre du bureau.</p>}
          {bureau.map((m) => (
            <div key={m.id} className="flex items-center justify-between p-3 hover:bg-[var(--bg-surface-hover)] transition-colors">
              <div className="flex items-center gap-3">
                {m.photo ? <Image src={m.photo} alt={m.nom} width={40} height={40} className="w-10 h-10 rounded-full object-cover border border-[var(--border-subtle)]" /> : <div className="w-10 h-10 rounded-full bg-[var(--bg-input)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] text-sm">👤</div>}
                <div>
                  <p className="text-[13px] font-bold uppercase tracking-wide text-[var(--accent-orange)]">{m.role}</p>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{m.nom || "Nom à compléter"}</p>
                </div>
              </div>
              <div className="flex gap-2">
                {canWrite && <button onClick={() => startEditBureau(m)} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">Modifier</button>}
                {canDeleteContent && <button onClick={() => handleDeleteBureau(m.id)} className="text-sm text-[var(--danger)] hover:text-[var(--danger-hover)] transition-colors">Supprimer</button>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Galerie */}
      <div className="content-card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-[var(--text-primary)]">Galerie</h2>
          {canWrite && (
          <>
          <input ref={galerieRef} type="file" accept="image/*" multiple onChange={handleUploadGalerie} className="hidden" />
          <button onClick={() => galerieRef.current?.click()} disabled={uploading === "galerie"} className="bg-[var(--accent-purple)] text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50">
            {uploading === "galerie" ? "Upload..." : "+ Ajouter des photos"}
          </button>
          {uploadError && <p className="text-sm text-[var(--danger)]">{uploadError}</p>}
          </>
          )}
        </div>
        {galerie.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Aucune photo dans la galerie.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mt-2">
            {galerie.map((p) => (
              <div key={p.id} className="group relative">
                <Image src={p.url} alt="" width={320} height={112} className="w-full h-28 object-cover rounded-lg border border-[var(--border-subtle)]" />
                {canDeleteContent && <button onClick={() => handleDeleteGalerie(p.id)} className="absolute top-1.5 right-1.5 bg-[var(--danger)] hover:bg-[var(--danger-hover)] text-white rounded-full w-5 h-5 text-sm hidden group-hover:flex items-center justify-center transition-colors shadow-lg">×</button>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
