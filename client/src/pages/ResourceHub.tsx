import React, { useState } from "react";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { 
  Library, 
  Search, 
  FileText, 
  Download, 
  Eye, 
  ArrowRight, 
  BookOpen, 
  FileCheck,
  Layout,
  Gavel,
  Star
} from "lucide-react";
import { cn } from "@/lib/utils";

const typeIcons: Record<string, any> = {
  guide: BookOpen,
  template: Layout,
  form: FileText,
  checklist: FileCheck,
  law_summary: Gavel,
};

export default function ResourceHub() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  const { data: categories } = trpc.resources.listCategories.useQuery();
  const { data: resources, isLoading } = trpc.resources.listResources.useQuery({
    search: search || undefined,
    categoryId: selectedCategory || undefined
  });

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 uppercase tracking-wider">
            <Library className="w-3 h-3" />
            Document Library
          </div>
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight">Resource Hub</h1>
            <p className="text-slate-500 text-sm sm:text-base max-w-2xl">
              Access templates, legal guides, and administrative forms to navigate your journey.
            </p>
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar Categories */}
          <aside className="w-full md:w-64 space-y-4 shrink-0">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 px-2">Categories</h3>
            <div className="space-y-1">
              <button
                onClick={() => setSelectedCategory(null)}
                className={cn(
                  "w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition-all",
                  selectedCategory === null ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "text-slate-600 hover:bg-slate-100"
                )}
              >
                All Resources
              </button>
              {categories?.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    "w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition-all",
                    selectedCategory === cat.id ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 space-y-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                placeholder="Search documents, guides, or forms..." 
                className="pl-10 h-12"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-2xl"></div>
                ))}
              </div>
            ) : !resources || resources.length === 0 ? (
              <div className="py-20 text-center space-y-4 border-2 border-dashed border-slate-100 rounded-3xl">
                <Library className="w-16 h-16 text-slate-200 mx-auto" />
                <h3 className="text-xl font-bold text-slate-700">No resources found</h3>
                <p className="text-slate-500">Try adjusting your search or category.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resources.map((resource) => (
                  <ResourceCard key={resource.id} resource={resource} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function ResourceCard({ resource }: { resource: any }) {
  const Icon = typeIcons[resource.resourceType] || FileText;
  
  return (
    <Card className="group hover:border-indigo-200 transition-all shadow-none border-slate-200 overflow-hidden flex flex-col">
      <CardHeader className="p-5 space-y-3 flex-1">
        <div className="flex justify-between items-start">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
            <Icon className="w-5 h-5 text-indigo-600" />
          </div>
          {resource.isFeatured && (
            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none gap-1 py-0.5 text-[10px] font-bold">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              Featured
            </Badge>
          )}
        </div>
        <div className="space-y-1">
          <Badge variant="outline" className="text-[10px] uppercase font-bold py-0 text-slate-400">
            {resource.resourceType.replace("_", " ")}
          </Badge>
          <h3 className="text-lg font-black uppercase tracking-tight line-clamp-2 group-hover:text-indigo-700 transition-colors">
            {resource.title}
          </h3>
          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
            {resource.description}
          </p>
        </div>
      </CardHeader>
      <CardFooter className="p-5 pt-0">
        <div className="w-full pt-4 border-t border-slate-100 flex items-center justify-between">
          <div className="flex gap-4">
            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
              <Eye className="w-3 h-3" />
              {resource.viewCount}
            </div>
            {resource.fileUrl && (
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                <Download className="w-3 h-3" />
                {resource.downloadCount}
              </div>
            )}
          </div>
          <Link href={`/resources/${resource.slug}`}>
            <Button size="sm" variant="ghost" className="text-xs font-bold uppercase tracking-wider gap-1 hover:bg-indigo-50 hover:text-indigo-700">
              Open Resource
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </CardFooter>
    </Card>
  );
}
