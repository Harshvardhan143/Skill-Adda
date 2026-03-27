export function getCourseColor(courseId: string | undefined): string {
    if (!courseId) return "hsl(220, 70%, 50%)"; // fallback blue
    let hash = 0;
    for (let i = 0; i < courseId.length; i++) {
        hash = courseId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, 70%, 50%)`;
}
