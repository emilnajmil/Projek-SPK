-- CreateTable
CREATE TABLE `users` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `username` VARCHAR(50) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `namaLengkap` VARCHAR(100) NOT NULL,
    `role` VARCHAR(191) NOT NULL DEFAULT 'ADMIN',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `users_username_key`(`username`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `kriteria` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `bobot` DOUBLE NOT NULL,
    `jenis` ENUM('benefit', 'cost') NOT NULL,
    `satuan` VARCHAR(191) NOT NULL,
    `urutan` INTEGER NOT NULL,

    UNIQUE INDEX `kriteria_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `alternatif` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `kode` VARCHAR(191) NOT NULL,
    `nama` VARCHAR(191) NOT NULL,
    `kabupaten` VARCHAR(191) NOT NULL,
    `kategori` VARCHAR(191) NOT NULL,
    `sumberUrl` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `alternatif_kode_key`(`kode`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `nilai_matriks` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `alternatifId` INTEGER NOT NULL,
    `kriteriaId` INTEGER NOT NULL,
    `nilai` DOUBLE NOT NULL,

    UNIQUE INDEX `nilai_matriks_alternatifId_kriteriaId_key`(`alternatifId`, `kriteriaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `hasil_perhitungan` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `namaSkenario` VARCHAR(191) NOT NULL,
    `bobotJson` JSON NOT NULL,
    `spearmanRho` DOUBLE NOT NULL,
    `irisanTop5` INTEGER NOT NULL,
    `detailJson` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `nilai_matriks` ADD CONSTRAINT `nilai_matriks_alternatifId_fkey` FOREIGN KEY (`alternatifId`) REFERENCES `alternatif`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `nilai_matriks` ADD CONSTRAINT `nilai_matriks_kriteriaId_fkey` FOREIGN KEY (`kriteriaId`) REFERENCES `kriteria`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
