-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Waktu pembuatan: 17 Jun 2026 pada 02.24
-- Versi server: 8.4.3
-- Versi PHP: 8.3.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Basis data: `forum_tigaraksa`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `activity_logs`
--

CREATE TABLE `activity_logs` (
  `id` varchar(50) NOT NULL,
  `username` varchar(50) NOT NULL,
  `role` varchar(20) NOT NULL,
  `action` varchar(100) NOT NULL,
  `target_type` varchar(50) DEFAULT NULL,
  `target_id` varchar(50) DEFAULT NULL,
  `target_name` varchar(255) DEFAULT NULL,
  `details` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `activity_logs`
--

INSERT INTO `activity_logs` (`id`, `username`, `role`, `action`, `target_type`, `target_id`, `target_name`, `details`, `created_at`) VALUES
('1781535102254', 'superadmin', 'superadmin', 'menghapus semua riwayat', 'sistem', '-', '-', NULL, '2026-06-15 21:51:42'),
('1781535956141', 'superadmin', 'superadmin', 'menghapus aspirasi', 'aspirasi', '1781512258172', 'gaga', NULL, '2026-06-15 22:05:56'),
('1781536603251', 'superadmin', 'superadmin', 'menambah galeri', 'galeri', '1781536603246', 'edada', NULL, '2026-06-15 22:16:43'),
('1781536628143', 'babi', 'admin', 'menambah galeri', 'galeri', '1781536628140', 'gaga', NULL, '2026-06-15 22:17:08'),
('1781536667941', 'bima', 'admin', 'menambah galeri', 'galeri', '1781536667936', 'ybol', NULL, '2026-06-15 22:17:47'),
('1781536697150', 'bima', 'admin', 'mengedit kegiatan', 'kegiatan', '1781513134249', 'gaga', NULL, '2026-06-15 22:18:17'),
('1781551645768', 'bima', 'admin', 'menambah galeri', 'galeri', '1781551645763', 'dadaadada', NULL, '2026-06-16 02:27:25'),
('1781557253467', 'superadmin', 'superadmin', 'menghapus galeri', 'galeri', '1781460859332', 'cccccccccccccccccccccccccccccccccccccccccc', NULL, '2026-06-16 04:00:53'),
('1781563033749', 'superadmin', 'superadmin', 'menghapus admin', 'admin', '1780978786507', 'bima', NULL, '2026-06-16 05:37:13'),
('1781591016187', 'superadmin', 'superadmin', 'mengedit kegiatan', 'kegiatan', '1781513134249', 'Test Kegiatan', NULL, '2026-06-16 13:23:36'),
('1781619812679', 'superadmin', 'superadmin', 'menambah kegiatan', 'kegiatan', '1781619812655', 'uivgiyu', NULL, '2026-06-16 21:23:32'),
('1781619840142', 'gatan', 'admin', 'menambah kegiatan', 'kegiatan', '1781619840138', 'uhyygyu', NULL, '2026-06-16 21:24:00'),
('1781619862219', 'gatan', 'admin', 'menambah kegiatan', 'kegiatan', '1781619862216', 'gggggg', NULL, '2026-06-16 21:24:22'),
('1781619953028', 'superadmin', 'superadmin', 'menambah kegiatan', 'kegiatan', '1781619953023', 'tyufufty', NULL, '2026-06-16 21:25:53'),
('1781620022239', 'gatan', 'admin', 'menambah kegiatan', 'kegiatan', '1781620022236', 'uuuu', NULL, '2026-06-16 21:27:02'),
('1781620103976', 'gatan', 'admin', 'menambah kegiatan', 'kegiatan', '1781620103973', 'qweqcqe', NULL, '2026-06-16 21:28:23'),
('1781621148792', 'gatan', 'admin', 'menambah galeri', 'galeri', '1781621148788', '23fdwq3d', NULL, '2026-06-16 21:45:48'),
('1781621156400', 'gatan', 'admin', 'menambah galeri', 'galeri', '1781621156397', 'wefwewe', NULL, '2026-06-16 21:45:56'),
('1781621166614', 'gatan', 'admin', 'menambah galeri', 'galeri', '1781621166611', 'wfwfawfaw', NULL, '2026-06-16 21:46:06'),
('1781621727149', 'superadmin', 'superadmin', 'menambah galeri', 'galeri', '1781621727142', 'giviuviyu', NULL, '2026-06-16 21:55:27');

-- --------------------------------------------------------

--
-- Struktur dari tabel `admins`
--

CREATE TABLE `admins` (
  `id` varchar(50) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('superadmin','admin') DEFAULT 'admin',
  `createdAt` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `admins`
--

INSERT INTO `admins` (`id`, `username`, `password`, `role`, `createdAt`) VALUES
('1', 'superadmin', 'super123', 'superadmin', '2026-06-09 06:00:15'),
('1780962646860', 'gatan', 'gatan123', 'admin', '2026-06-09 06:50:46'),
('1781366883528', 'olip', 'olip123', 'admin', '2026-06-13 23:08:03'),
('1781514577437', 'babi', 'super123', 'admin', '2026-06-15 16:09:37');

-- --------------------------------------------------------

--
-- Struktur dari tabel `aspirasi`
--

CREATE TABLE `aspirasi` (
  `id` varchar(50) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `judul` varchar(255) NOT NULL,
  `isi` text NOT NULL,
  `tanggal` datetime DEFAULT CURRENT_TIMESTAMP,
  `dibaca` tinyint(1) DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `aspirasi`
--

INSERT INTO `aspirasi` (`id`, `nama`, `email`, `judul`, `isi`, `tanggal`, `dibaca`) VALUES
('1781512612924', 'gaga', 'fafaf@gmail.com', 'gfasdf', 'qeqc3irjwifnwaufhweifjwfiwejf8wehfwefnwufcnseufnqweuenfiuwfnspeufnw4ufnw3fiowen fuwanfuwfnwufnwfuwnfcuwanfwaufnwcufnwufnwcucnwucnwfuwnfuwhfuwhfuhwaufwhafuwahjfuwhfuwhfwufhwufhwufhawfuhwaucwhuwhuwa', '2026-06-15 15:36:52', 1);

-- --------------------------------------------------------

--
-- Struktur dari tabel `dokumen`
--

CREATE TABLE `dokumen` (
  `id` varchar(50) NOT NULL,
  `judul` varchar(255) NOT NULL,
  `deskripsi` text,
  `file` json DEFAULT NULL,
  `tglDibuat` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `dokumen`
--

INSERT INTO `dokumen` (`id`, `judul`, `deskripsi`, `file`, `tglDibuat`) VALUES
('1781008624102', 'dada', 'dada', '[{\"url\": \"/uploads/dokumen/1781008624098-SKP_Feb.pdf\", \"nama\": \"SKP_Feb.pdf\"}]', '2026-06-09 19:37:04'),
('1781365682014', 'gaga', 'dada', '[{\"url\": \"/uploads/dokumen/1781365681995-Screenshot 2026-04-12 095848.png\", \"nama\": \"Screenshot 2026-04-12 095848.png\"}]', '2026-06-13 22:48:02');

-- --------------------------------------------------------

--
-- Struktur dari tabel `galeri`
--

CREATE TABLE `galeri` (
  `id` varchar(50) NOT NULL,
  `deskripsi` varchar(255) NOT NULL,
  `kegiatan` varchar(255) DEFAULT 'Umum',
  `foto` json DEFAULT NULL,
  `tglDibuat` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `galeri`
--

INSERT INTO `galeri` (`id`, `deskripsi`, `kegiatan`, `foto`, `tglDibuat`) VALUES
('1781435101984', 'Gatan', 'gagaga', '[\"/uploads/galeri/1781435101979-Screenshot (1).png\"]', '2026-06-14 18:05:01'),
('1781536603246', 'edada', 'dada', '[\"/uploads/galeri/1781536603241-Screenshot 2026-04-23 112319.png\"]', '2026-06-15 22:16:43'),
('1781536628140', 'gaga', '58eru', '[\"/uploads/galeri/1781536628135-Screenshot 2026-04-12 181959.png\"]', '2026-06-15 22:17:08'),
('1781536667936', 'ybol', 'ubupo', '[\"/uploads/galeri/1781536667934-Screenshot 2026-04-23 201307.png\"]', '2026-06-15 22:17:47'),
('1781551645763', 'dadaadada', 'asdwqead', '[\"/uploads/galeri/1781551645756-Screenshot 2026-04-12 200322.png\"]', '2026-06-16 02:27:25'),
('1781621148788', '23fdwq3d', 'wefwesfw', '[\"/uploads/galeri/1781621148785-Screenshot 2026-04-23 150655.png\"]', '2026-06-16 21:45:48'),
('1781621156397', 'wefwewe', 'wefwefwe', '[\"/uploads/galeri/1781621156387-Screenshot 2026-04-12 195952.png\"]', '2026-06-16 21:45:56'),
('1781621166611', 'wfwfawfaw', 'qeqwdqwdqw', '[\"/uploads/galeri/1781621166604-Screenshot 2026-04-13 084130.png\"]', '2026-06-16 21:46:06'),
('1781621727142', 'giviuviyu', '7gh8pgb78uipg', '[\"/uploads/galeri/1781621727141-Screenshot 2026-04-26 080653.png\"]', '2026-06-16 21:55:27');

-- --------------------------------------------------------

--
-- Struktur dari tabel `kegiatan`
--

CREATE TABLE `kegiatan` (
  `id` varchar(50) NOT NULL,
  `judul` varchar(255) NOT NULL,
  `deskripsi` text NOT NULL,
  `tanggal` date NOT NULL,
  `lokasi` varchar(255) NOT NULL,
  `gambar` json DEFAULT NULL,
  `tglDibuat` datetime DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `kegiatan`
--

INSERT INTO `kegiatan` (`id`, `judul`, `deskripsi`, `tanggal`, `lokasi`, `gambar`, `tglDibuat`) VALUES
('1781513134249', 'Test Kegiatan', '<p>Test Kegiatan</p>\r\n', '2026-06-22', 'We', '[\"/uploads/kegiatan/1781591016163-Screenshot (6).png\"]', '2026-06-15 15:45:34'),
('1781619812655', 'uivgiyu', '<p>tkvi</p>\r\n', '2026-07-02', 'ygygu', '[\"/uploads/kegiatan/1781619812652-Screenshot 2026-04-12 180254.png\"]', '2026-06-16 21:23:32'),
('1781619840138', 'uhyygyu', '<p>ytffug</p>\r\n', '2026-06-06', 'yt futf', '[\"/uploads/kegiatan/1781619840137-Screenshot 2026-04-12 181757.png\"]', '2026-06-16 21:24:00'),
('1781619862216', 'gggggg', '<p>hioiibnn</p>\r\n', '2026-06-25', 'tdhjctyftyyfiu', '[\"/uploads/kegiatan/1781619862215-Screenshot 2026-04-12 181757.png\"]', '2026-06-16 21:24:22'),
('1781619953023', 'tyufufty', '<p>uguytuu</p>\r\n', '2026-06-06', 'Gatan', '[\"/uploads/kegiatan/1781619953017-Screenshot 2026-04-12 201144.png\"]', '2026-06-16 21:25:53'),
('1781620022236', 'uuuu', '<p>edqwdq</p>\r\n', '2026-06-17', 'dqwdqwdq', '[\"/uploads/kegiatan/1781620022235-Screenshot 2026-04-14 210104.png\"]', '2026-06-16 21:27:02'),
('1781620103973', 'qweqcqe', '<p>qceqwcq</p>\r\n', '2026-06-25', 'Gatan', '[\"/uploads/kegiatan/1781620103972-Screenshot 2026-04-12 211044.png\"]', '2026-06-16 21:28:23');

--
-- Indeks untuk tabel yang dibuang
--

--
-- Indeks untuk tabel `activity_logs`
--
ALTER TABLE `activity_logs`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `admins`
--
ALTER TABLE `admins`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Indeks untuk tabel `aspirasi`
--
ALTER TABLE `aspirasi`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `dokumen`
--
ALTER TABLE `dokumen`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `galeri`
--
ALTER TABLE `galeri`
  ADD PRIMARY KEY (`id`);

--
-- Indeks untuk tabel `kegiatan`
--
ALTER TABLE `kegiatan`
  ADD PRIMARY KEY (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
