import { useAuth } from "@/context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { hapusEventKalender } from "@/services/kalender";
import {
  batalkanPengingatTugas,
  jadwalkanPengingatTugas,
} from "@/services/notifikasi";
import { ambilTugasDariApi } from "@/services/tugasService";
import type { Lampiran } from "@/types/lampiran";
import { Tugas } from "@/types/tugas";
import { getStatusBerikutnya } from "@/utils/status";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
// Modul 1 - Type & Array of Object: daftar tugas dengan struktur tipe Tugas
const dataAwal: Tugas[] = [
  {
    id: "1",
    judul: "Laporan Praktikum Modul 1",
    matkul: "Pemrograman Mobile",
    deadline: "2026-10-10",
    status: "belum",
  },
  {
    id: "2",
    judul: "Tugas Basis Data - Normalisasi",
    matkul: "Basis Data",
    deadline: "2026-10-08",
    status: "proses",
  },
  {
    id: "3",
    judul: "Essay Etika Profesi",
    matkul: "Etika Profesi",
    deadline: "2026-10-05",
    status: "selesai",
  },
  {
    id: "4",
    judul: "Implementasi Linked List",
    matkul: "Struktur Data",
    deadline: "2026-10-12",
    status: "proses",
  },
  {
    id: "5",
    judul: "Quiz Penjadwalan CPU",
    matkul: "Sistem Operasi",
    deadline: "2026-10-07",
    status: "selesai",
  },
  {
    id: "6",
    judul: "Dokumen SRS Aplikasi Kasir",
    matkul: "Rekayasa Perangkat Lunak",
    deadline: "2026-10-14",
    status: "belum",
  },
  {
    id: "7",
    judul: "Makalah Algoritma A*",
    matkul: "Kecerdasan Buatan",
    deadline: "2026-10-16",
    status: "proses",
  },
  {
    id: "8",
    judul: "Render Objek 3D Sederhana",
    matkul: "Grafika Komputer",
    deadline: "2026-10-18",
    status: "belum",
  },
  {
    id: "9",
    judul: "Latihan Query JOIN Oracle SQL",
    matkul: "Basis Data",
    deadline: "2026-10-06",
    status: "selesai",
  },
  {
    id: "10",
    judul: "Laporan Praktikum Modul 2",
    matkul: "Pemrograman Mobile",
    deadline: "2026-10-20",
    status: "belum",
  },
  {
    id: "11",
    judul: "Tugas Stack dan Queue",
    matkul: "Struktur Data",
    deadline: "2026-10-09",
    status: "selesai",
  },
  {
    id: "12",
    judul: "Studi Kasus Deadlock",
    matkul: "Sistem Operasi",
    deadline: "2026-10-13",
    status: "proses",
  },
  {
    id: "13",
    judul: "Diagram UML Use Case",
    matkul: "Rekayasa Perangkat Lunak",
    deadline: "2026-10-11",
    status: "proses",
  },
  {
    id: "14",
    judul: "Presentasi Kode Etik Profesi",
    matkul: "Etika Profesi",
    deadline: "2026-10-22",
    status: "belum",
  },
  {
    id: "15",
    judul: "Klasifikasi Sederhana dengan Decision Tree",
    matkul: "Kecerdasan Buatan",
    deadline: "2026-10-25",
    status: "belum",
  },
];

interface TugasContextType {
  daftarTugas: Tugas[];
  siap: boolean;
  sedangMemuat: boolean;
  pesanError: string;
  tambahTugas: (
    judul: string,
    matkul: string,
    deadline: string,
    lampiran?: Lampiran[],
  ) => void;
  ubahStatus: (id: string) => void;
  hapusTugas: (id: string) => void;
  muatDariApi: () => void;
  simpanEventKalender: (id: string, eventId: string) => void;
}

// Papan pengumuman bersama: nilai default null
const TugasContext = createContext<TugasContextType | null>(null);

export function TugasProvider({ children }: { children: ReactNode }) {
  const [daftarTugas, setDaftarTugas] = useState<Tugas[]>(dataAwal);
  const [sedangMemuat, setSedangMemuat] = useState(false);
  const [pesanError, setPesanError] = useState("");

  // Modul 4 - AsyncStorage: data tugas tetap ada setelah aplikasi ditutup
  const { user } = useAuth();
  const kunci = user ? `tugas:${user.id}` : null;
  const [kunciTermuat, setKunciTermuat] = useState<string | null>(null);
// Modul 4 - AsyncStorage: data tugas tetap ada setelah aplikasi ditutup
  useEffect(() => {
    setKunciTermuat(null);
    setDaftarTugas(dataAwal);
    if (!kunci) return;
    let batal = false;
    AsyncStorage.getItem(kunci)
      .then((isi) => {
        if (batal) return;
        if (isi) setDaftarTugas(JSON.parse(isi));
        setKunciTermuat(kunci);
      })
      .catch(() => setPesanError("Gagal membaca data tersimpan"));
    return () => {
      batal = true;
    };
  }, [kunci]);

  useEffect(() => {
    // Simpan hanya setelah data akun ini selesai dibaca
    if (kunci && kunci === kunciTermuat) {
      AsyncStorage.setItem(kunci, JSON.stringify(daftarTugas));
    }
  }, [daftarTugas, kunciTermuat, kunci]);

  function tambahTugas(
    judul: string,
    matkul: string,
    deadline: string,
    lampiran: Lampiran[] = [],
  ) {
    const tugasBaru: Tugas = {
      id: Date.now().toString(),
      judul,
      matkul,
      deadline,
      status: "belum",
      lampiran,
    };
    setDaftarTugas([tugasBaru, ...daftarTugas]);

    // Jadwalkan pengingat, lalu simpan "nomor resi"-nya ke tugas
    jadwalkanPengingatTugas(tugasBaru).then((ids) => {
      if (ids.length > 0) simpanNotifikasi(tugasBaru.id, ids);
    });
  }

  function ubahStatus(id: string) {
    const tugas = daftarTugas.find((t) => t.id === id);
    if (!tugas) return;
    const statusBaru = getStatusBerikutnya(tugas.status);

    if (statusBaru === "selesai") {
      // Tugas selesai: batalkan pengingat & hapus event kalender
      batalkanPengingatTugas(tugas.id, tugas.notifikasiIds);
      if (tugas.eventKalenderId) hapusEventKalender(tugas.eventKalenderId);
      setDaftarTugas((lama) =>
        lama.map((t) =>
          t.id === id
            ? {
                ...t,
                status: statusBaru,
                eventKalenderId: undefined,
                notifikasiIds: undefined,
              }
            : t,
        ),
      );
      return;
    }

    // Keluar dari "selesai" (siklus status): jadwalkan pengingat lagi
    if (tugas.status === "selesai") {
      jadwalkanPengingatTugas(tugas).then((ids) => {
        if (ids.length > 0) simpanNotifikasi(id, ids);
      });
    }
    setDaftarTugas((lama) =>
      lama.map((t) => (t.id === id ? { ...t, status: statusBaru } : t)),
    );
  }

  // Simpan ID notifikasi ke tugas, supaya bisa dibatalkan nanti
  function simpanNotifikasi(id: string, ids: string[]) {
    setDaftarTugas((lama) =>
      lama.map((t) => (t.id === id ? { ...t, notifikasiIds: ids } : t)),
    );
  }

  // Simpan ID event kalender ke tugas, supaya bisa dihapus saat selesai
  function simpanEventKalender(id: string, eventId: string) {
    setDaftarTugas((lama) =>
      lama.map((t) => (t.id === id ? { ...t, eventKalenderId: eventId } : t)),
    );
  }

  function hapusTugas(id: string) {
    // Kalau tugas punya event di kalender HP, hapus juga event-nya
    const tugas = daftarTugas.find((t) => t.id === id);
    if (tugas?.eventKalenderId) {
      hapusEventKalender(tugas.eventKalenderId);
    }
    // Batalkan juga pengingat notifikasinya
    batalkanPengingatTugas(id, tugas?.notifikasiIds);
    setDaftarTugas(daftarTugas.filter((t) => t.id !== id));
  }

  // Modul 3 - then/catch: memproses hasil API dan menangani error
  function muatDariApi() {
    setSedangMemuat(true);
    setPesanError("");

    ambilTugasDariApi(10)
      .then((hasil) => {
        // Buang data API lama (id berawalan "api-"), pasang yang baru di depan
        // Hanya tambahkan yang belum ada, supaya perubahanmu tidak tertimpa
        setDaftarTugas((lama) => [
          ...hasil.filter((h) => !lama.some((t) => t.id === h.id)),
          ...lama,
        ]);
      })
      .catch((error: Error) => {
        setPesanError(error.message);
      })
      .finally(() => {
        setSedangMemuat(false);
      });
  }

  return (
    <TugasContext.Provider
      value={{
        daftarTugas,
        siap: kunci !== null && kunci === kunciTermuat,
        sedangMemuat,
        pesanError,
        tambahTugas,
        ubahStatus,
        hapusTugas,
        muatDariApi,
        simpanEventKalender,
      }}
    >
      {children}
    </TugasContext.Provider>
  );
}

// Hook buatan sendiri supaya pemakaian di halaman lebih singkat
export function useTugas(): TugasContextType {
  const konteks = useContext(TugasContext);
  if (konteks === null) {
    throw new Error("useTugas harus dipakai di dalam TugasProvider");
  }
  return konteks;
}
