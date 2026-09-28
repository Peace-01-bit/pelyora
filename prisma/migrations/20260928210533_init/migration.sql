-- CreateTable
CREATE TABLE "CatalogState" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "seededAt" TIMESTAMP(3),

    CONSTRAINT "CatalogState_pkey" PRIMARY KEY ("id")
);
