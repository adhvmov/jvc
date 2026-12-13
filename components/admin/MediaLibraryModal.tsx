'use client'

import { useState, useEffect } from 'react'
import { MediaFile, fetchMedia, uploadImage } from '@/utils/adminApi'

interface Props {
    token: string
    onSelect: (url: string) => void
    onClose: () => void
}

export default function MediaLibraryModal({ token, onSelect, onClose }: Props) {
    const [files, setFiles] = useState<MediaFile[]>([])
    const [loading, setLoading] = useState(false)
    const [uploading, setUploading] = useState(false)

    const loadFiles = async () => {
        setLoading(true)
        try {
            const data = await fetchMedia(token)
            setFiles(data)
        } catch (err) {
            console.error(err)
            alert('Failed to load media library')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadFiles()
    }, [])

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setUploading(true)
        try {
            const url = await uploadImage(file, token)
            // Reload list to show new image
            await loadFiles()
            // Optionally select it immediately
            // onSelect(url) 
        } catch (err: any) {
            alert('Upload failed: ' + err.message)
        } finally {
            setUploading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[80vh] flex flex-col">
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-bold">Media Library</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">✕</button>
                </div>

                <div className="p-4 border-b bg-gray-50 flex justify-between items-center">
                    <span className="text-sm text-gray-600">{files.length} images found</span>
                    <label className="btn-primary cursor-pointer">
                        {uploading ? 'Uploading...' : 'Upload New'}
                        <input type="file" className="hidden" accept="image/*" onChange={handleUpload} disabled={uploading} />
                    </label>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                    {loading ? (
                        <div className="flex justify-center items-center h-full">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                            {files.map((file) => (
                                <div
                                    key={file.name}
                                    className="group relative border rounded-md overflow-hidden hover:shadow-md cursor-pointer aspect-square bg-gray-100"
                                    onClick={() => onSelect(file.url)}
                                >
                                    <img
                                        src={file.url}
                                        alt={file.name}
                                        className="w-full h-full object-cover"
                                        loading="lazy"
                                    />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-end p-2">
                                        <div className="text-xs text-white bg-black/50 px-1 rounded truncate w-full">
                                            {file.name}
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {files.length === 0 && (
                                <div className="col-span-full text-center text-gray-500 py-10">
                                    No images found on server.
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="p-4 border-t flex justify-end">
                    <button onClick={onClose} className="btn-secondary">Close</button>
                </div>
            </div>
        </div>
    )
}
