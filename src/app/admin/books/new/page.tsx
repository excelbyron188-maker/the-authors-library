import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { BookEditor } from "@/components/admin/book-editor";
export default async function NewBookPage(){const [categories,genres]=await Promise.all([prisma.category.findMany({where:{isActive:true},orderBy:{sortOrder:"asc"},select:{id:true,name:true}}),prisma.genre.findMany({where:{isActive:true},orderBy:{name:"asc"},select:{id:true,name:true}})]);return <><div className="admin-page-head"><div><Link href="/admin/books" className="admin-back-link"><ArrowLeft size={14}/> All books</Link><h1 className="admin-page-title">Create a new book.</h1><p className="admin-page-copy">A guided setup from title to publication.</p></div></div><BookEditor taxonomy={{categories,genres}}/></>;}
