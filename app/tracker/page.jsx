import Tracker from "@/components/Tracker";
export default async function Page({ searchParams }) { return <Tracker v={(await searchParams).v || "a"} />; }
