"use client";
import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api";

interface Message {
  id: string;
  nom: string;
  contact: string;
  message: string;
  lu: boolean;
  created_at: string;
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [selected, setSelected] = useState<Message | null>(null);

  async function load() {
    try {
      const res = await adminFetch("/api/admin/messages-contact");
      const data = await res.json();
      setMessages(Array.isArray(data) ? data : []);
    } catch {
      setMessages([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleMarkLu(id: string, lu: boolean) {
    await adminFetch("/api/admin/messages-contact", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, lu }),
    });
    await load();
    if (selected?.id === id) setSelected((s) => (s ? { ...s, lu } : null));
  }

  async function handleDelete(id: string) {
    await adminFetch("/api/admin/messages-contact", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setSelected(null);
    await load();
  }

  const nonLus = messages.filter((m) => !m.lu).length;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Messages de contact</h1>
        {nonLus > 0 && (
          <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {nonLus} non lu{nonLus > 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-4">
        {/* Liste */}
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {messages.length === 0 && <p className="text-sm text-gray-400 p-5">Aucun message.</p>}
          {messages.map((m) => (
            <div
              key={m.id}
              onClick={() => {
                setSelected(m);
                if (!m.lu) handleMarkLu(m.id, true);
              }}
              className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${
                selected?.id === m.id ? "bg-blue-50" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <p className={`text-sm ${m.lu ? "text-gray-600" : "font-bold text-gray-900"}`}>{m.nom}</p>
                {!m.lu && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />}
              </div>
              <p className="text-xs text-gray-400 mt-0.5">{m.contact}</p>
              <p className="text-xs text-gray-500 mt-1 truncate">{m.message}</p>
              <p className="text-xs text-gray-300 mt-1">
                {new Date(m.created_at).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          ))}
        </div>

        {/* Détail */}
        {selected ? (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="font-semibold text-gray-900">{selected.nom}</h2>
                <p className="text-sm text-gray-500">{selected.contact}</p>
                <p className="text-xs text-gray-300 mt-0.5">
                  {new Date(selected.created_at).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleMarkLu(selected.id, !selected.lu)}
                  className="text-xs text-blue-500 hover:text-blue-700"
                >
                  {selected.lu ? "Marquer non lu" : "Marquer lu"}
                </button>
                <button
                  onClick={() => handleDelete(selected.id)}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Supprimer
                </button>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-800 whitespace-pre-wrap">{selected.message}</p>
            </div>
            <div className="mt-4 flex gap-2">
              {/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(selected.contact) && (
                <button
                  onClick={() => {
                    window.location.href = `mailto:${selected.contact}`;
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
                >
                  Répondre par email
                </button>
              )}
              {/^[\d\s+\-().]{6,}$/.test(selected.contact) && (
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(selected.contact);
                    alert(`Numéro copié : ${selected.contact}`);
                  }}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700"
                >
                  Copier le numéro
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-center text-sm text-gray-400">
            Sélectionnez un message pour le lire
          </div>
        )}
      </div>
    </div>
  );
}
