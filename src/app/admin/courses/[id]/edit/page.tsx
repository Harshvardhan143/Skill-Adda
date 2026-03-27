'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { toast } from 'react-hot-toast';
import Link from 'next/link';

export default function EditCourse() {
    const router = useRouter();
    const params = useParams();
    const courseId = params.id as string;

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('General');
    const [type, setType] = useState('Free');
    const [price, setPrice] = useState(0);
    const [duration, setDuration] = useState('10 Hours');
    const [featured, setFeatured] = useState(false);
    const [offerCertificate, setOfferCertificate] = useState(false);
    const [certificateLink, setCertificateLink] = useState('');
    const [currentImage, setCurrentImage] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);

    const [modules, setModules] = useState<any[]>([]);

    useEffect(() => {
        if (courseId) {
            fetchCourseDetails();
        }
    }, [courseId]);

    const fetchCourseDetails = async () => {
        try {
            // Reusing existing public GET route
            const res = await fetch(`/api/courses/${courseId}`);
            const data = await res.json();

            if (data.success && data.course) {
                const c = data.course;
                setTitle(c.title || '');
                setDescription(c.description || '');
                setCategory(c.category || 'General');
                setType(c.type || 'Free');
                setPrice(c.price || 0);
                setDuration(c.duration || '');
                setFeatured(c.featured || false);
                setOfferCertificate(c.offerCertificate || false);
                setCertificateLink(c.certificateLink || '');
                setCurrentImage(c.image || '');
                setModules(c.modules || []);
            } else {
                toast.error('Failed to fetch course details');
                router.push('/admin/courses');
            }
        } catch (err) {
            toast.error('Network error fetching course.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateCourse = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            const formData = new FormData();

            formData.append('title', title);
            formData.append('description', description);
            formData.append('category', category);
            formData.append('type', type);
            formData.append('price', price.toString());
            formData.append('duration', duration);
            formData.append('featured', featured.toString());
            formData.append('offerCertificate', offerCertificate.toString());
            formData.append('certificateLink', certificateLink);

            const validModules = modules.filter(m => m.title.trim() !== '');
            if (validModules.length > 0) formData.append('modules', JSON.stringify(validModules));



            modules.forEach((mod, mIndex) => {
                if (mod.lessons) {
                    mod.lessons.forEach((lesson: any, lIndex: number) => {
                        if (lesson.videoFile) {
                            formData.append(`video_${mIndex}_${lIndex}`, lesson.videoFile);
                        }
                    });
                }
            });

            if (imageFile) {
                formData.append('image', imageFile);
            } else {
                formData.append('image', currentImage);
            }

            const res = await fetch(`/api/admin/courses/${courseId}`, {
                method: 'PUT',
                credentials: 'include',
                body: formData
            });

            const data = await res.json();

            if (data.success) {
                toast.success('Course updated successfully!');
                router.push('/admin/courses');
            } else {
                toast.error(data.error || 'Failed to update course');
            }
        } catch (err) {
            toast.error('Network error during update');
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) return <div className="text-gray-400">Loading Course Data...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center space-x-4">
                <Link href="/admin/courses" className="text-gray-400 hover:text-white transition-colors">&larr; Back</Link>
                <h1 className="text-2xl font-bold text-white">Edit Course Settings</h1>
            </div>

            <form onSubmit={handleUpdateCourse} className="bg-gray-800 rounded-xl p-6 border border-gray-700 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-2">Course Title <span className="text-red-500">*</span></label>
                        <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors" required />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-2">Description <span className="text-red-500">*</span></label>
                        <textarea value={description} onChange={e => setDescription(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors h-32" required />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
                        <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors">
                            <option>General</option>
                            <option>Programming</option>
                            <option>Design</option>
                            <option>Business</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
                        <select value={type} onChange={e => setType(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors">
                            <option>Free</option>
                            <option>Paid</option>
                        </select>
                    </div>
                    {type === 'Paid' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Course Price (₹)</label>
                            <input type="number" value={price} onChange={e => setPrice(Number(e.target.value))} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors" placeholder="e.g., 499" min="0" />
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Estimated Duration</label>
                        <input type="text" value={duration} onChange={e => setDuration(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors" />
                    </div>
                    <div className="flex items-center space-x-6 mt-8 col-span-2">
                        <div className="flex items-center space-x-3">
                            <input type="checkbox" id="featured" checked={featured} onChange={e => setFeatured(e.target.checked)} className="w-5 h-5 bg-gray-900 border-gray-700 rounded text-blue-400 focus:ring-blue-500" />
                            <label htmlFor="featured" className="text-sm font-medium text-gray-300 cursor-pointer">Mark as Featured Course</label>
                        </div>
                        <div className="flex items-center space-x-3">
                            <input type="checkbox" id="offerCertificate" checked={offerCertificate} onChange={e => setOfferCertificate(e.target.checked)} className="w-5 h-5 bg-gray-900 border-gray-700 rounded text-purple-400 focus:ring-purple-500" />
                            <label htmlFor="offerCertificate" className="text-sm font-medium text-gray-300 cursor-pointer">Offer Certificate on Completion</label>
                        </div>
                    </div>
                    {offerCertificate && (
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-gray-300 mb-2">Custom Certificate Link (Optional)</label>
                            <input type="text" value={certificateLink} onChange={e => setCertificateLink(e.target.value)} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors" placeholder="e.g., https://your-external-cert.com/id" />
                            <p className="text-xs text-gray-500 mt-2 italic">If provided, this link will be used instead of the automatically generated certificate.</p>
                        </div>
                    )}
                    <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-2">Cover Image Thumbnail</label>
                        {currentImage && (
                            <img src={currentImage} alt="Current Thumbnail" className="h-32 rounded-lg mb-4 object-cover border border-gray-700" />
                        )}
                        <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files?.[0] || null)} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-gray-700 file:text-white hover:file:bg-gray-600 transition-colors" />
                        <p className="text-xs text-gray-500 mt-2">Leave empty to keep current image</p>
                    </div>
                </div>

                <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
                    <div className="p-4 border-b border-gray-700 bg-gray-800/80 flex justify-between items-center">
                        <h3 className="text-lg font-semibold text-white">Course Modules & Lessons</h3>
                        <button type="button" onClick={() => setModules([...modules, { title: '', lessons: [] }])} className="text-sm px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors">+ Add Module</button>
                    </div>
                    <div className="p-6 space-y-6">
                        {modules.map((mod, mIndex) => (
                            <div key={mIndex} className="p-4 bg-gray-900 border border-gray-700 rounded-lg relative group space-y-4">
                                <div className="flex justify-between items-center bg-gray-800 p-2 rounded-lg border border-gray-700">
                                    <input type="text" placeholder={`Module ${mIndex + 1} Title`} value={mod.title} onChange={e => { const newM = [...modules]; newM[mIndex].title = e.target.value; setModules(newM); }} className="w-full bg-transparent text-white font-medium focus:outline-none focus:border-blue-500" />
                                    <button type="button" onClick={() => { const newM = [...modules]; newM.splice(mIndex, 1); setModules(newM); }} className="text-red-500 hover:text-red-400 text-sm font-semibold transition-colors px-4">
                                        Delete Module
                                    </button>
                                </div>
                                <div className="pl-4 border-l-2 border-gray-700 space-y-3">
                                    <div className="flex justify-between items-center">
                                        <h4 className="text-sm font-semibold text-gray-300">Lessons</h4>
                                        <button type="button" onClick={() => { const newM = [...modules]; if(!newM[mIndex].lessons) newM[mIndex].lessons = []; newM[mIndex].lessons.push({ title: '', description: '', duration: '', videoUrl: '' }); setModules(newM); }} className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 rounded text-white transition-colors">
                                            + Add Lesson
                                        </button>
                                    </div>
                                    {mod.lessons?.map((lesson: any, lIndex: number) => (
                                        <div key={lIndex} className="grid grid-cols-12 gap-2 mt-2 bg-gray-800 p-3 rounded-lg border border-gray-700">
                                            <div className="col-span-12 sm:col-span-4">
                                                <input type="text" placeholder="Lesson Title" value={lesson.title || ''} onChange={e => { const newM = [...modules]; newM[mIndex].lessons[lIndex].title = e.target.value; setModules(newM); }} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500" />
                                            </div>
                                            <div className="col-span-5 sm:col-span-3">
                                                <input type="text" placeholder="Duration" value={lesson.duration || ''} onChange={e => { const newM = [...modules]; newM[mIndex].lessons[lIndex].duration = e.target.value; setModules(newM); }} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500" />
                                            </div>
                                            <div className="col-span-5 sm:col-span-4">
                                                <div className="flex flex-col space-y-2">
                                                    <input type="text" placeholder="Video URL" value={lesson.videoUrl || ''} onChange={e => { const newM = [...modules]; newM[mIndex].lessons[lIndex].videoUrl = e.target.value; setModules(newM); }} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-blue-500" />
                                                    <input type="file" accept="video/*" onChange={e => { const newM = [...modules]; newM[mIndex].lessons[lIndex].videoFile = e.target.files?.[0] || null; setModules(newM); }} className="w-full text-[10px] text-gray-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-gray-700 file:text-white hover:file:bg-gray-600 transition-colors" title="Upload local video" />
                                                </div>
                                            </div>
                                            <div className="col-span-2 sm:col-span-1 flex justify-end items-center">
                                                <button type="button" onClick={() => { const newM = [...modules]; newM[mIndex].lessons.splice(lIndex, 1); setModules(newM); }} className="text-red-500 hover:text-red-400">
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                                                </button>
                                            </div>
                                            <div className="col-span-12">
                                                <textarea placeholder="Lesson Description" value={lesson.description || ''} onChange={e => { const newM = [...modules]; newM[mIndex].lessons[lIndex].description = e.target.value; setModules(newM); }} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 min-h-[60px]" rows={2} />
                                            </div>
                                        </div>
                                    ))}
                                    {(!mod.lessons || mod.lessons.length === 0) && <p className="text-sm text-gray-500 italic">No lessons added to this module.</p>}
                                </div>
                                <div className="pl-4 border-l-2 border-purple-800/30 space-y-3 mt-4">
                                    <div className="flex justify-between items-center">
                                        <h4 className="text-sm font-semibold text-purple-300 mb-2">Module Quiz (Optional)</h4>
                                        <button type="button" onClick={() => { const newM = [...modules]; if(!newM[mIndex].quiz) newM[mIndex].quiz = []; newM[mIndex].quiz.push({ question: '', options: ['', '', '', ''], correctAnswer: '', marks: 1 }); setModules(newM); }} className="text-xs px-2 py-1 bg-purple-700 hover:bg-purple-600 rounded text-white transition-colors">
                                            + Add Question
                                        </button>
                                    </div>
                                    {mod.quiz?.map((q: any, qIndex: number) => (
                                        <div key={qIndex} className="grid grid-cols-1 gap-2 mt-2 bg-purple-900/10 p-3 rounded-lg border border-purple-800/30">
                                            <div className="flex gap-2 items-center">
                                                <span className="text-purple-400 font-bold text-xs shrink-0">Q{qIndex + 1}.</span>
                                                <input type="text" placeholder="Question Text" value={q.question} onChange={e => { const newM = [...modules]; newM[mIndex].quiz[qIndex].question = e.target.value; setModules(newM); }} className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-purple-500" />
                                                <input type="number" placeholder="Marks" value={q.marks || 1} onChange={e => { const newM = [...modules]; newM[mIndex].quiz[qIndex].marks = parseInt(e.target.value) || 1; setModules(newM); }} className="w-20 bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-purple-500" title="Marks for this question" />
                                                <button type="button" onClick={() => { const newM = [...modules]; newM[mIndex].quiz.splice(qIndex, 1); setModules(newM); }} className="text-red-500 hover:text-red-400 px-2">✕</button>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2 mt-1 pl-6">
                                                {[0, 1, 2, 3].map(optIdx => (
                                                    <input key={optIdx} type="text" placeholder={`Option ${optIdx + 1}`} value={q.options?.[optIdx] || ''} onChange={e => { const newM = [...modules]; if(!newM[mIndex].quiz[qIndex].options) newM[mIndex].quiz[qIndex].options = []; newM[mIndex].quiz[qIndex].options[optIdx] = e.target.value; setModules(newM); }} className="bg-gray-900 border border-gray-700 rounded-lg px-2 py-1 text-xs text-gray-300 focus:outline-none focus:border-purple-500" />
                                                ))}
                                            </div>
                                            <div className="pl-6 mt-1">
                                                <input type="text" placeholder="Exact Correct Answer Text" value={q.correctAnswer} onChange={e => { const newM = [...modules]; newM[mIndex].quiz[qIndex].correctAnswer = e.target.value; setModules(newM); }} className="w-full bg-green-900/20 border border-green-800/50 rounded-lg px-3 py-1 text-xs text-green-400 focus:outline-none focus:border-green-500" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                        {modules.length === 0 && <p className="text-gray-500 text-sm">No modules added yet.</p>}
                    </div>
                </div>


                <div className="flex justify-end pt-4 border-t border-gray-700 space-x-3">
                    <button type="button" onClick={() => router.push('/admin/courses')} className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium transition-colors">Cancel</button>
                    <button type="submit" disabled={isSaving || !title || !description} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-white font-medium transition-colors">
                        {isSaving ? 'Saving...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
}
