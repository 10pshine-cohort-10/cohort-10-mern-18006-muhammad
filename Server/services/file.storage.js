
async function uploadImage(file, editor) {
    const formData = new FormData();

    formData.append("image", file);

    const response = await fetch(
        "http://localhost:5000/api/uploads",
        {
            method: "POST",
            body: formData,
        }
    );

    if (!response.ok) {
        throw new Error("Image upload failed");
    }

    const data = await response.json();

    editor.chain().focus().setImage({
        src: data.url,
        alt: file.name,
    }).run();
}
