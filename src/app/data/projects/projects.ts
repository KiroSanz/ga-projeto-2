export type Project = {
    slug: string;
    title: string;
    type: string;
    description: string;
    cover: string;
    featured: boolean;
};

export const projects: Project[] = [
    {
        slug: "residencia-mw",
        title: "Residência MW",
        type: "Residencial",
        description: "Projeto residencial completo.",
        cover: "/img/andre.jpg",
        featured: true,
    },
    {
        slug: "otica",
        title: "Ótica",
        type: "Comercial",
        description: "Projeto comercial.",
        cover: "/img/Otica 1.jpg",
        featured: true,
    },
    {
        slug: "quarto-rp",
        title: "Quarto RP",
        type: "Interiores",
        description: "Quarto projetado sob medida.",
        cover: "/img/Quarto RP 1.png",
        featured: false,
    },
];