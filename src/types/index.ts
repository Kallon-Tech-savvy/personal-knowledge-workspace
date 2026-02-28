export interface Note {
    id: string;
    title: string;
    content: string;
    tags: string[]; // tag IDs
    folderId?: string; // Optional folder ID
    createdAt: number;
    updatedAt: number;
}

export interface Folder {
    id: string;
    name: string;
    createdAt: number;
}

export interface Tag {
    id: string;
    name: string;
    color?: string; // Hex color for the tag
}

export interface pkwstate {
    notes: Record<string, Note>;
    folders: Record<string, Folder>;
    tags: Record<string, Tag>;
}
