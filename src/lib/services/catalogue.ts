import "server-only";
import { prisma } from "@/lib/db/prisma";

export async function listPublishedBooks(input?: { q?: string; category?: string; genre?: string; sort?: string; page?: number; pageSize?: number }) {
  const page = Math.max(1, input?.page ?? 1);
  const pageSize = Math.min(30, Math.max(1, input?.pageSize ?? 12));
  const q = input?.q?.trim().slice(0, 100);
  const where = {
    status: "PUBLISHED" as const,
    ...(q ? { OR: [
      { title: { contains: q, mode: "insensitive" as const } },
      { subtitle: { contains: q, mode: "insensitive" as const } },
      { description: { contains: q, mode: "insensitive" as const } },
    ] } : {}),
    ...(input?.category ? { categories: { some: { category: { slug: input.category } } } } : {}),
    ...(input?.genre ? { genres: { some: { genre: { slug: input.genre } } } } : {}),
  };
  const orderBy = input?.sort === "price-low" ? { price: "asc" as const }
    : input?.sort === "price-high" ? { price: "desc" as const }
    : input?.sort === "oldest" ? { publishedAt: "asc" as const }
    : { publishedAt: "desc" as const };

  const [items, total] = await prisma.$transaction([
    prisma.book.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, slug: true, title: true, subtitle: true, authorName: true,
        description: true, price: true, currency: true, coverImageUrl: true,
        isFeatured: true, publishedAt: true,
        categories: { select: { category: { select: { id: true, name: true, slug: true } } } },
        genres: { select: { genre: { select: { id: true, name: true, slug: true } } } },
        _count: { select: { reviews: { where: { status: "PUBLISHED" } } } },
      },
    }),
    prisma.book.count({ where }),
  ]);
  return {
    items: items.map((book) => ({ ...book, price: book.price.toString(), categories: book.categories.map((item) => item.category), genres: book.genres.map((item) => item.genre) })),
    page,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getPublishedBook(slug: string) {
  const book = await prisma.book.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      id: true, slug: true, title: true, subtitle: true, description: true, authorName: true,
      price: true, currency: true, coverImageUrl: true, allowPreview: true, publishedAt: true,
      categories: { select: { category: { select: { id: true, name: true, slug: true } } } },
      genres: { select: { genre: { select: { id: true, name: true, slug: true } } } },
      previews: { where: { isPublished: true }, orderBy: { sortOrder: "asc" }, select: { id: true, title: true, description: true, sortOrder: true } },
      files: { where: { kind: { in: ["PREVIEW_PDF", "PREVIEW_EPUB"] }, deliveryType: "AUTHENTICATED", resourceType: "RAW" }, select: { kind: true } },
      reviews: { where: { status: "PUBLISHED" }, orderBy: { createdAt: "desc" }, take: 8, select: { id: true, rating: true, title: true, body: true, createdAt: true, user: { select: { firstName: true, lastName: true } } } },
      _count: { select: { reviews: { where: { status: "PUBLISHED" } } } },
    },
  });
  if (!book) return null;
  const ratings = book.reviews.map((review) => review.rating);
  const averageRating = ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : null;
  return {
    ...book,
    price: book.price.toString(),
    categories: book.categories.map((item) => item.category),
    genres: book.genres.map((item) => item.genre),
    averageRating,
    reviewCount: book._count.reviews,
    previewFormat: book.files.some((file) => file.kind === "PREVIEW_EPUB") ? "EPUB" : book.files.some((file) => file.kind === "PREVIEW_PDF") ? "PDF" : null,
  };
}

function automaticBookWhere(rule: unknown) {
  const value = rule && typeof rule === "object" ? rule as { categoryIds?: unknown; genreIds?: unknown } : {};
  const categoryIds = Array.isArray(value.categoryIds) ? value.categoryIds.filter((id): id is string => typeof id === "string" && id.length > 0) : [];
  const genreIds = Array.isArray(value.genreIds) ? value.genreIds.filter((id): id is string => typeof id === "string" && id.length > 0) : [];
  return {
    status: "PUBLISHED" as const,
    ...(categoryIds.length ? { categories: { some: { categoryId: { in: categoryIds } } } } : {}),
    ...(genreIds.length ? { genres: { some: { genreId: { in: genreIds } } } } : {}),
  };
}

export async function listPublishedCollections() {
  const collections = await prisma.collection.findMany({
    where: { status: "PUBLISHED" }, orderBy: [{ displayOrder: "asc" }, { publishedAt: "desc" }], take: 40,
    select: { id: true, slug: true, name: true, description: true, coverImageUrl: true, type: true, rule: true,
      books: { where: { book: { status: "PUBLISHED" } }, orderBy: { sortOrder: "asc" }, take: 4, select: { book: { select: { id: true, slug: true, title: true, coverImageUrl: true, authorName: true } } } },
    },
  });
  return Promise.all(collections.map(async (collection) => {
    if (collection.type === "AUTOMATIC") {
      const where = automaticBookWhere(collection.rule);
      const [count, books] = await Promise.all([
        prisma.book.count({ where }),
        prisma.book.findMany({ where, orderBy: { publishedAt: "desc" }, take: 4, select: { id: true, slug: true, title: true, coverImageUrl: true, authorName: true } }),
      ]);
      return { ...collection, _count: { books: count }, books };
    }
    return { ...collection, _count: { books: collection.books.length }, books: collection.books.map((item) => item.book) };
  }));
}

export async function listFeaturedCollections() {
  const collections = await prisma.collection.findMany({
    where: { status: "PUBLISHED", isFeatured: true },
    orderBy: { displayOrder: "asc" }, take: 8,
    select: { id: true, slug: true, name: true, description: true, coverImageUrl: true, type: true, rule: true,
      books: { where: { book: { status: "PUBLISHED" } }, orderBy: { sortOrder: "asc" }, take: 4, select: { book: { select: { id: true, slug: true, title: true, coverImageUrl: true, authorName: true } } } },
    },
  });
  return Promise.all(collections.map(async (collection) => {
    if (collection.type === "AUTOMATIC") {
      const where = automaticBookWhere(collection.rule);
      const [count, books] = await Promise.all([
        prisma.book.count({ where }),
        prisma.book.findMany({ where, orderBy: { publishedAt: "desc" }, take: 4, select: { id: true, slug: true, title: true, coverImageUrl: true, authorName: true } }),
      ]);
      return { ...collection, _count: { books: count }, books };
    }
    return { ...collection, _count: { books: collection.books.length }, books: collection.books.map((item) => item.book) };
  }));
}

export async function getPublishedCollection(slug: string) {
  const collection = await prisma.collection.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      id: true, slug: true, name: true, description: true, coverImageUrl: true, bannerImageUrl: true, type: true, rule: true,
      books: { where: { book: { status: "PUBLISHED" } }, orderBy: { sortOrder: "asc" },
        select: { book: { select: { id: true, slug: true, title: true, subtitle: true, authorName: true, coverImageUrl: true, price: true, currency: true } } },
      },
    },
  });
  if (!collection) return null;
  if (collection.type === "AUTOMATIC") {
    const books = await prisma.book.findMany({ where: automaticBookWhere(collection.rule), orderBy: { publishedAt: "desc" }, take: 100,
      select: { id: true, slug: true, title: true, subtitle: true, authorName: true, coverImageUrl: true, price: true, currency: true },
    });
    return { ...collection, books: books.map((book) => ({ ...book, price: book.price.toString() })) };
  }
  return { ...collection, books: collection.books.map((item) => ({ ...item.book, price: item.book.price.toString() })) };
}

export async function getPublicCategories() {
  return prisma.category.findMany({
    where: { isActive: true, books: { some: { book: { status: "PUBLISHED" } } } },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, slug: true },
  });
}

export async function getFeaturedQuote() {
  return prisma.quote.findFirst({
    where: { status: "PUBLISHED", isFeatured: true },
    orderBy: { publishedAt: "desc" },
    select: { id: true, text: true, attribution: true },
  });
}
