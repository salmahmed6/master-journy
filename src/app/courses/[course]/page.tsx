import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ClassWebsite from "@/components/ClassWebsite";
import { COURSES, isCourseId } from "@/lib/site-data";

interface CoursePageProps {
  params: Promise<{ course: string }>;
}

export async function generateMetadata({
  params
}: CoursePageProps): Promise<Metadata> {
  const { course } = await params;

  if (!isCourseId(course)) {
    return {
      title: "Course Not Found"
    };
  }

  return {
    title: COURSES[course].name,
    description: COURSES[course].description
  };
}

export default async function CoursePage({ params }: CoursePageProps) {
  const { course } = await params;

  if (!isCourseId(course)) {
    notFound();
  }

  return <ClassWebsite initialCourse={course} />;
}
